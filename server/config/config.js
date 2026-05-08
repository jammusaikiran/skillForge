// config/config.js

const config = {
    PORT: process.env.PORT || 3000,
    DB_URI: process.env.DB_URI ,
    SECRET_KEY: process.env.SECRET_KEY,
    API_KEY: process.env.API_KEY,
    CODE_RUNNER_API_URL: process.env.CODE_RUNNER_API_URL || "https://emkc.org/api/v2/piston/execute"
};


module.exports = config;
