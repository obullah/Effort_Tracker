const axios = require("axios");

const DEFAULT_PAGE_SIZE = 50;
const JIRA_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const buildClient = () => {
  const baseUrl = process.env.JIRA_BASE_URL?.replace(/\/jira\/?$/, "");
  const email = process.env.JIRA_EMAIL;
  const token = process.env.JIRA_API_TOKEN;

  if (!baseUrl || !email || !token) {
    const error = new Error("Jira configuration is missing");
    error.status = 500;
    throw error;
  }

  const auth = Buffer.from(`${email}:${token}`).toString("base64");

  return axios.create({
    baseURL: `${baseUrl}/rest/api/3`,
    headers: {
      Authorization: `Basic ${auth}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
  });
};

const validateDate = (value, fieldName) => {
  if (!value || !JIRA_DATE_PATTERN.test(value)) {
    const error = new Error(`${fieldName} must be in YYYY-MM-DD format`);
    error.status = 400;
    throw error;
  }
};

const normalizeUsers = (users) => {
  if (!users) {
    return [];
  }

  const values = Array.isArray(users) ? users : String(users).split(",");

  return values
    .map((value) => String(value).trim().toLowerCase())
    .filter(Boolean);
};

const toComparableDate = (value) => {
  return new Date(value).toISOString().slice(0, 10);
};

const buildUserMatchers = (users) => {
  return users.map((value) => value.toLowerCase());
};

const matchesUser = (author, userMatchers) => {
  if (!userMatchers.length) {
    return true;
  }

  const candidates = [
    author?.displayName,
    author?.emailAddress,
    author?.accountId,
  ]
    .filter(Boolean)
    .map((value) => String(value).toLowerCase());

  return userMatchers.some((matcher) => candidates.includes(matcher));
};

const fetchAllIssues = async (client, from, to) => {
  const issues = [];
  let nextPageToken;

  do {
    const payload = {
      jql: `worklogDate >= "${from}" AND worklogDate <= "${to}" ORDER BY updated DESC`,
      fields: ["summary", "worklog"],
      maxResults: DEFAULT_PAGE_SIZE,
    };

    if (nextPageToken) {
      payload.nextPageToken = nextPageToken;
    }

    const response = await client.post("/search/jql", payload);

    const page = response.data;
    issues.push(...page.issues);
    nextPageToken = page.nextPageToken;
  } while (nextPageToken);

  return issues;
};

const fetchFullWorklogs = async (client, issueIdOrKey) => {
  const worklogs = [];
  let startAt = 0;
  let total = 0;

  do {
    const response = await client.get(`/issue/${issueIdOrKey}/worklog`, {
      params: {
        startAt,
        maxResults: 100,
      },
    });

    const page = response.data;
    worklogs.push(...page.worklogs);
    total = page.total ?? worklogs.length;
    startAt += page.maxResults ?? 100;
  } while (worklogs.length < total);

  return worklogs;
};

const getIssueWorklogs = async (client, issue) => {
  const inlineWorklogs = issue.fields?.worklog?.worklogs ?? [];
  const total = issue.fields?.worklog?.total ?? inlineWorklogs.length;

  if (inlineWorklogs.length >= total) {
    return inlineWorklogs;
  }

  return fetchFullWorklogs(client, issue.key);
};

const formatHours = (seconds) => {
  return Number((seconds / 3600).toFixed(2));
};

const buildSummary = (rows) => {
  const totalSeconds = rows.reduce((sum, row) => sum + row.timeSpentSeconds, 0);
  const uniqueUsers = new Set(rows.map((row) => row.user));
  const uniqueIssues = new Set(rows.map((row) => row.issueKey));

  return {
    totalEntries: rows.length,
    totalHours: formatHours(totalSeconds),
    users: uniqueUsers.size,
    issues: uniqueIssues.size,
  };
};

const fetchJiraWorklogs = async (users, from, to) => {
  validateDate(from, "from");
  validateDate(to, "to");

  if (from > to) {
    const error = new Error("from date cannot be after to date");
    error.status = 400;
    throw error;
  }

  const normalizedUsers = normalizeUsers(users);
  const userMatchers = buildUserMatchers(normalizedUsers);
  const client = buildClient();

  try {
    const issues = await fetchAllIssues(client, from, to);
    const rows = [];

    for (const issue of issues) {
      const worklogs = await getIssueWorklogs(client, issue);

      for (const worklog of worklogs) {
        const startedDate = toComparableDate(worklog.started);

        if (startedDate < from || startedDate > to) {
          continue;
        }

        if (!matchesUser(worklog.author, userMatchers)) {
          continue;
        }

        rows.push({
          id: worklog.id,
          user: worklog.author?.displayName || worklog.author?.emailAddress || "Unknown user",
          issue: `${issue.key} - ${issue.fields?.summary || "Untitled issue"}`,
          issueKey: issue.key,
          started: startedDate,
          time: formatHours(worklog.timeSpentSeconds || 0),
          timeSpentSeconds: worklog.timeSpentSeconds || 0,
          comment:
            worklog.comment?.content?.[0]?.content?.[0]?.text ||
            worklog.timeSpent ||
            "",
        });
      }
    }

    rows.sort((left, right) => {
      if (left.started === right.started) {
        return left.user.localeCompare(right.user);
      }

      return right.started.localeCompare(left.started);
    });

    return {
      rows,
      summary: buildSummary(rows),
    };
  } catch (error) {
    console.error("STATUS:", error.response?.status);
    console.error("DATA:", error.response?.data);

    if (error.response) {
      error.status = error.response.status;
      error.details = error.response.data;
      error.message =
        error.response.data?.errorMessages?.join(", ") ||
        error.response.data?.message ||
        error.message;
    }

    throw error;
  }
};

module.exports = { fetchJiraWorklogs };
