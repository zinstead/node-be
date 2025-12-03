const mysql = require("mysql");

const db = mysql.createPool({
  host: "127.0.0.1",
  database: "db_01",
  user: "root",
  password: "admin123",
});

// const user = {username: "spider-man-2", password: "pcc1234" };
// const user = { id: 4, username: "aaaa", password: "0000" };
// const sqlStr = "insert into users (username, password) values (?, ?)";
// const sqlStr = "insert into users set ?";
// const sqlStr = "update users set ? where id=?";
// const sqlStr = "delete from users where id=?";
const sqlStr = "update users set status=1 where id=?";

db.query(sqlStr, 5, (err, result) => {
  if (err) {
    console.log(err.message);
    return;
  }
  if (result.affectedRows === 1) {
    console.log("成功", result);
  }
});
