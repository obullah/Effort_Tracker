const { fetchJiraWorklogs } = require("../services/jira.service");

const getReport = async (req, res) => {
  console.log("API HIT");

  try {
    const { users, from, to } = req.body;

    const data = await fetchJiraWorklogs(users, from, to);

    res.json(data);
  } catch (error) {
    console.error("CONTROLLER ERROR:", error.response?.data || error.message);
    res.status(error.status || 500).json({
      error: error.message || "Failed to fetch Jira data",
      details: error.details,
    });
  }
};

module.exports = { getReport };
