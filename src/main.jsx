import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { profile, period, changeEra, seed } from "./model";
import { context, dbRequest as request, go, read, save } from "./Common";
import { Home, Detail, Chat } from "./Stage";
import {
  Editor,
  Ideas,
  IdeaForm,
  Gallery,
  Viewer,
  Eras,
  NewEra,
  World,
} from "./Studio";
import { History, ExportPage, Share, Guest } from "./Archive";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/eb-garamond/latin-400.css";
import "./style.css";
import "./studio.css";

const screens = {
  home: Home,
  detail: Detail,
  chat: Chat,
  edit: Editor,
  create: Editor,
  ideas: Ideas,
  idea: IdeaForm,
  gallery: Gallery,
  view: Viewer,
  history: History,
  export: ExportPage,
  share: Share,
  eras: Eras,
  newEra: NewEra,
  world: World,
  guest: Guest,
};
const clamp = (i, len) => (i + len) % len;
let serial = 0;
function App({ initial }) {
  const [route, routeTo] = useState(location.hash),
    [all, setAll] = useState(initial),
    [message, setMessage] = useState(""),
    [fault, failure] = useState(false),
    [scale, resize] = useState(1);
  const dbState = useRef(initial),
    timer = useRef(),
    pos = useRef(null);
  let [page = "home", id, arg] = route.slice(1).split("/");
  if (!Object.hasOwn(screens, page)) page = "home";
  const [focus, setFocus] = useState(() => localStorage.getItem("oc.focus"));
  let c = all.find((x) => x.id === (id || focus)) || all[0],
    d = profile(c),
    era = period(c),
    look = c.looks[era.look] || c.looks[0],
    Screen = screens[page];
  const toast = (m) => {
    clearTimeout(timer.current);
    setMessage(m);
    timer.current = setTimeout(() => setMessage(""), 3200);
  };
  function update(next) {
    const list = dbState.current;
    let updated = list.some((x) => x.id === next.id)
      ? list.map((x) => (x.id === next.id ? next : x))
      : [next, ...list];
    setAll(updated);
    dbState.current = updated;
    save("characters", updated).then(
      () => failure(false),
      () => failure(true),
    );
  }
  function open(p = "detail", a = "") {
    go(p, p === "home" || p === "create" ? "" : c.id, a);
  }
  function focusOn(key) {
    setFocus(key);
    localStorage.setItem("oc.focus", key);
  }
  useEffect(() => {
    if (id && page !== "guest") focusOn(c.id);
  }, [id, page]);
  useEffect(() => {
    function fit() {
      resize(
        window.innerWidth >= 960
          ? Math.max(
              0.65,
              Math.min(
                window.innerWidth / 1440,
                window.innerHeight / 900,
                1.32,
              ),
            )
          : 1,
      );
    }
    const sync = () => {
      serial++;
      pos.current = null;
      routeTo(location.hash);
      window.scrollTo(0, 0);
    };
    fit();
    addEventListener("resize", fit);
    addEventListener("hashchange", sync);
    return () => {
      removeEventListener("resize", fit);
      removeEventListener("hashchange", sync);
    };
  }, []);
  const choose = async (target, { outfit, activate, enter } = {}) => {
    const request = ++serial;
    let updated = target;
    if (activate) updated = { ...target, era: activate };
    if (outfit != null) updated = changeEra(updated, { look: outfit });
    const l = updated.looks[period(updated).look];
    try {
      await Promise.all(
        [l.scene, l.image, updated.cover].filter(Boolean).map((src) => {
          let img = new Image();
          img.src = src;
          return img.decode();
        }),
      );
    } catch {
      if (serial === request) {
        pos.current = null;
        toast("加载图片失败，已保留当前形象。请重试");
      }
      return;
    }
    if (request !== serial) return;
    pos.current = null;
    if (updated !== target) update(updated);
    focusOn(target.id);
    if (enter) go("detail", target.id);
  };
  function cycle(delta) {
    if (page === "home") {
      let next = clamp((pos.current ?? all.indexOf(c)) + delta, all.length);
      pos.current = next;
      choose(all[next]);
    } else if (page === "detail" && c.looks.length > 1) {
      let next = clamp((pos.current ?? era.look) + delta, c.looks.length);
      pos.current = next;
      choose(c, { outfit: next });
    }
  }
  useEffect(() => {
    function keys(e) {
      if (
        document.querySelector("dialog[open]") ||
        e.defaultPrevented ||
        /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
      )
        return;
      if (["ArrowLeft", "ArrowRight"].includes(e.key))
        cycle(e.key === "ArrowLeft" ? -1 : 1);
      if (
        e.key === "Escape" &&
        !["home", "chat", "guest", "view"].includes(page)
      )
        open(
          page === "detail" || page === "create"
            ? "home"
            : page === "idea"
              ? "ideas"
              : page === "newEra"
                ? "eras"
                : "detail",
        );
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  let friends = all.filter((x) => profile(x).world === d.world);
  const mode = page === "home" || page === "detail";
  return (
    <context.Provider
      value={{
        all,
        c,
        d,
        era,
        look,
        page,
        arg,
        id,
        open,
        update,
        choose,
        cycle,
        friends,
        toast,
        focusOn,
      }}
    >
      <div
        className={"app " + page}
        style={{
          "--tone": look.tone,
          "--scene": 'url("' + look.scene + '")',
          "--hue": look.hue + "deg",
          "--scale": scale,
        }}
      >
        <div className={mode ? "canvas" : "pages"}>
          <Screen
            key={
              page +
              (page === "home" || page === "detail" || page === "view"
                ? ""
                : id || "")
            }
          />
        </div>
        {message && (
          <div role="status" className="toast">
            {message}
          </div>
        )}
        {fault && (
          <div className="toast warn">本机保存失败，请释放浏览器空间并重试</div>
        )}
      </div>
    </context.Provider>
  );
}
const root = createRoot(document.getElementById("root"));
const fail = () =>
  root.render(
    <p style={{ color: "white", padding: 48 }}>
      无法打开本地角色库，请允许浏览器在此网站保存数据后刷新。
    </p>,
  );
request.onerror = fail;
request.onsuccess = async () => {
  try {
    let initial = await read("characters");
    if (!initial) {
      initial = seed();
      await save("characters", initial);
    }
    root.render(<App initial={initial} />);
  } catch {
    fail();
  }
};
