var express = require("express");
var router = express.Router();
const formidable = require("formidable");
const path = require("path");
const jwt = require("jsonwebtoken");
const { expressjwt } = require("express-jwt");
const db = require("../db");
const bcryptjs = require("bcryptjs");
const { Joi, validateBody } = require("express-joi-validations");
const { jwtSecretKey } = require("../config");

const registerBody = Joi.object({
  username: Joi.string().alphanum().min(1).max(10).required(),
  password: Joi.string()
    .pattern(/^[\S]{6,12}$/)
    .required(),
});

const updateUserinfoBody = Joi.object({
  id: Joi.number().integer().min(1).required(),
  nickname: Joi.string().required(),
  email: Joi.string().email().required(),
});

const updatePwdBody = Joi.object({
  password: Joi.string()
    .pattern(/^[\S]{6,12}$/)
    .required(),
});

const updatePortraitBody = Joi.object({
  portrait: Joi.string().dataUri().required(),
});

router.use(function (req, res, next) {
  res.cc = function (err, code = 1) {
    res.send({
      code,
      message: err instanceof Error ? err.message : err,
    });
  };
  next();
});

router.post("/register", validateBody(registerBody), (req, res) => {
  const { username, password } = req.body;
  const sqlStr = "select * from ev_users where username=?";
  db.query(sqlStr, username, (err, results) => {
    if (err) return res.cc(err);
    if (results.length > 0) {
      return res.cc("用户名已存在");
    }
    const pwd = bcryptjs.hashSync(password, 10);
    const user = { username, password: pwd };
    const insertSql = "insert into ev_users set ?";
    db.query(insertSql, user, (err, results) => {
      if (err) return res.cc(err);
      if (results.affectedRows !== 1) {
        return res.cc("注册失败");
      }
      res.cc("注册成功", 0);
    });
  });
});

router.post("/login", validateBody(registerBody), (req, res) => {
  const { username, password } = req.body;

  const sqlStr = "select * from ev_users where username=?";
  db.query(sqlStr, username, (err, results) => {
    if (err) return res.cc(err);
    if (results.length !== 1) {
      return res.cc("登录失败");
    }
    const compareResult = bcryptjs.compareSync(password, results[0].password);
    if (!compareResult) return res.cc("用户名或密码不正确");
    const user = { ...results[0], password: "", portrait: "" };
    const token =
      "Bearer " +
      jwt.sign(user, jwtSecretKey, {
        algorithm: "HS256",
        expiresIn: "24h",
      });
    res.json({ code: 0, msg: "登录成功", token });
    // req.session.user = { username };
    // res.render("index", { title: "首页" });
  });
});

// function auth(req, res, next) {
//   if (req.session.user) {
//     return next();
//   }
//   res.status(401).json({ code: 1, msg: "未登录" });
// }
// router.use(auth);

router.use(expressjwt({ secret: jwtSecretKey, algorithms: ["HS256"] }));

router.get("/userinfo", (req, res) => {
  // const session = req.session;
  // res.json({ code: 0, data: session });
  const auth = req.auth;
  const sqlStr =
    "select id, username, nickname, email, portrait from ev_users where id=?";
  db.query(sqlStr, auth.id, (err, results) => {
    if (err) return res.cc(err);
    if (results.length !== 1) return res.cc("获取用户信息失败");
    res.json({ code: 0, data: results[0] });
  });
});

router.post("/userinfo", validateBody(updateUserinfoBody), (req, res) => {
  const auth = req.auth;
  if (Number(req.body.id) !== auth.id) {
    return res.cc("无效的id");
  }
  const sqlStr = "update ev_users set ? where id=?";
  db.query(sqlStr, [req.body, req.body.id], (err, results) => {
    if (err) return res.cc(err);
    if (results.affectedRows !== 1) return res.cc("更新用户信息失败");
    res.cc("更新用户信息成功", 0);
  });
});

router.post("/update/password", validateBody(updatePwdBody), (req, res) => {
  const auth = req.auth;
  const { password } = req.body;
  const pwd = bcryptjs.hashSync(password, 10);
  const sqlStr = "update ev_users set password=? where id=?";
  db.query(sqlStr, [pwd, auth.id], (err, results) => {
    if (err) return res.cc(err);
    if (results.affectedRows !== 1) return res.cc("重置密码失败");
    res.cc("重置密码成功", 0);
  });
});

router.post(
  "/update/portrait",
  validateBody(updatePortraitBody),
  (req, res) => {
    const auth = req.auth;
    const { portrait } = req.body;
    const sqlStr = "update ev_users set portrait=? where id=?";
    db.query(sqlStr, [portrait, auth.id], (err, results) => {
      if (err) return res.cc(err);
      if (results.affectedRows !== 1) return res.cc("更新头像失败");
      res.cc("更新头像成功", 0);
    });
  }
);

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.cc("已退出登录", 0);
  });
});

router.post("/portrait", (req, res) => {
  const form = formidable({
    uploadDir: path.resolve(__dirname, "../public/images"),
    keepExtensions: true,
  });

  form.parse(req, (err, fields, files) => {
    if (err) {
      next(err);
      return;
    }
    const fileName = "/images/" + files.portrait.newFilename;
    res.send(fileName);
  });
});

module.exports = router;
