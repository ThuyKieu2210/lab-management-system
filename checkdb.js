require('dotenv').config({path: './backend/.env'});
const db = require('./backend/config/database');
db.query("SELECT user_id, name, email, role FROM Users", (e, r) => {
    console.log("--- USERS ---");
    console.log(r);
    db.query("SELECT * FROM DeviceReports", (e2, r2) => {
        console.log("--- REPORTS ---");
        console.log(r2);
        process.exit(0);
    });
});
