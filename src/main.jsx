import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowRight, Check, CodeXml, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import "./styles.css";

const directions = {
  a: { label: "方向 A", name: "静谧留白", title: "把下一次选择，留给更清醒的自己。", copy: "进入你的职业探索空间，继续整理兴趣、能力与每一次选择留下的线索。" },
  b: { label: "方向 B", name: "微光实验", title: "登录你的成长坐标。", copy: "系统已准备好上次的探索记录。微弱信号只负责提示状态，不打扰你的判断。" },
};

const getDirection = () => (window.location.hash === "#/b" ? "b" : "a");

function BrandMark() {
  return <div className="brand-mark" aria-label="生涯坐标"><span className="brand-symbol"><i /><i /><i /></span><strong>生涯坐标</strong><span>Career Atlas</span></div>;
}

function ProjectCard({ experimental }) {
  return (
    <article className="project-card">
      <div className="project-meta"><span>最近项目</span><span className="project-state"><i /> 已同步</span></div>
      <h2>数字文创 · 职业探索</h2>
      <p>从视觉表达、技术实践与学习偏好中，整理更可信的成长线索。</p>
      <div className="project-progress"><span><b>07</b> 当前阶段</span><span><b>64%</b> 探索进度</span></div>
      {experimental && <div className="signal-line" aria-hidden="true" />}
    </article>
  );
}

function LoginForm({ experimental }) {
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const submit = (event) => { event.preventDefault(); setMessage("演示界面已验证，接入身份服务后即可登录。"); };

  return (
    <section className="login-card" aria-labelledby="login-title">
      <div className="login-heading"><span className="status-label"><i /> {experimental ? "安全通道在线" : "欢迎回来"}</span><h2 id="login-title">登录账户</h2><p>继续你的职业探索记录。</p></div>
      <form onSubmit={submit}>
        <label className="field"><span>账号</span><span className="field-control"><Mail size={18} aria-hidden="true" /><input name="email" type="email" autoComplete="email" placeholder="name@example.com" required /></span></label>
        <label className="field"><span>密码</span><span className="field-control"><LockKeyhole size={18} aria-hidden="true" /><input name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="输入密码" required minLength={6} /><button className="icon-button" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "隐藏密码" : "显示密码"}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
        <div className="form-options"><label className="check-label"><input type="checkbox" name="remember" /><span><Check size={12} /></span>记住我</label><a href="#forgot">忘记密码</a></div>
        <button className="primary-button" type="submit">登录账户 <ArrowRight size={18} /></button>
        {message && <p className="form-message" role="status">{message}</p>}
      </form>
      <div className="divider"><span>或使用</span></div>
      <div className="providers"><button type="button"><span className="provider-g">G</span> Google</button><button type="button"><CodeXml size={18} /> GitHub</button></div>
      <p className="signup">还没有账户？ <a href="#register">创建账户</a></p>
    </section>
  );
}

function App() {
  const [direction, setDirection] = useState(getDirection);
  const content = directions[direction];
  const experimental = direction === "b";
  useEffect(() => { const onHashChange = () => setDirection(getDirection()); window.addEventListener("hashchange", onHashChange); return () => window.removeEventListener("hashchange", onHashChange); }, []);

  return (
    <main className={`page direction-${direction}`}>
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      <section className="login-shell">
        <div className="brand-panel"><BrandMark /><div className="brand-copy"><span className="direction-label">{content.label} · {content.name}</span><h1>{content.title}</h1><p>{content.copy}</p></div><ProjectCard experimental={experimental} /><p className="system-note"><i /> 数据仅保存在你的学习空间</p></div>
        <div className="form-panel"><LoginForm experimental={experimental} /><nav className="direction-nav" aria-label="切换设计方向"><a className={direction === "a" ? "active" : ""} href="#/a">A 静谧留白</a><a className={direction === "b" ? "active" : ""} href="#/b">B 微光实验</a></nav></div>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
