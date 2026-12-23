import { Knowledge } from "./Knowledge";
import React, { useEffect, useState, useRef } from "react";
import { flushSync } from "react-dom";
import {
  drawing,
  rotationSet,
  homeLook,
  wardrobe,
  withCostumes,
} from "./showcase";
import { captureEntrance } from "./Reveal";
import { motionQuery } from "./motion";
import { createRoot } from "react-dom/client";
import {
  profile,
  period,
  changeEra,
  seed,
  stageLook,
  visibleCharacters,
  isHiddenSample,
  withSampleArt,
} from "./model";
import { context, dbRequest as request, go, Modal } from "./Common";
import { commitLibrary, applyPreview, same } from "./library";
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
import "./desktop.css";
import "./thumbnail.css";
import "./portrait.css";
import "./showcase.css";
import "./reveal.css";

import { IdeaBoard } from "./IdeaBoard";
import "./board.css";
import "./demo.css";
const screens = {
  knowledge: Knowledge,
  home: Home,
  detail: Detail,
  chat: Chat,
  edit: Editor,
  create: Editor,
  ideas: IdeaBoard,
  library: Ideas,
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
    [library, setLibrary] = useState(initial),
    [message, setMessage] = useState(null),
    [fault, failure] = useState(false),
    [conflict, setConflict] = useState(null),
    [scale, resize] = useState(1);
  const [entry, setEntry] = useState(null);
  const finishEntry = React.useCallback(() => setEntry(null), []);
  const all = React.useMemo(() => visibleCharacters(library), [library]);
  const dbState = useRef(initial),
    timer = useRef(null),
    pos = useRef(null);
  let [page = "home", id, arg] = route.slice(1).split("/");
  const hidden = page !== "guest" && isHiddenSample(id);
  if (hidden) {
    page = "home";
    id = arg = undefined;
  }
  useEffect(() => {
    if (hidden) location.replace("#home");
  }, [hidden]);
  if (!Object.hasOwn(screens, page)) page = "home";
  const [focus, setFocus] = useState(() => localStorage.getItem("oc.focus"));
  let c = all.find((x) => x.id === (id || focus)) || all[0],
    d = profile(c),
    era = period(c),
    sourceLook =
      page === "home" ? homeLook(c) : c.looks[era.look] || c.looks[0],
    look = React.useMemo(() => stageLook(sourceLook), [sourceLook]),
    Screen = screens[page];
  const toast = (m, action) => {
    clearTimeout(timer.current);
    setMessage({ m, action });
    timer.current = setTimeout(() => setMessage(null), action ? 6500 : 3200);
  };
  const pending = useRef(0);
  async function update(next, draft = null) {
    const list = dbState.current;
    const base = list.find((x) => x.id === next.id);
    const updated = base
      ? list.map((x) => (x === base ? next : x))
      : [next, ...list];
    const ticket = ++pending.current;
    dbState.current = updated;
    setLibrary(updated);
    try {
      const result = await commitLibrary(
        request.result,
        (stored) => applyPreview(stored || [], base, next),
        draft,
      );
      if (result.stale) {
        if (ticket === pending.current) {
          dbState.current = list;
          setLibrary(list);
        }
        toast("另一窗口已更新资料，请刷新后再核对。");
        return false;
      }
      if (ticket === pending.current) {
        const sorted = result.list.map((x) => {
          const local = updated.find((y) => y.id === x.id);
          return same(local, x) ? local : x;
        });
        dbState.current = sorted;
        setLibrary(sorted);
        failure(false);
      }
      if (result.copy) setConflict(result.copy);
      return true;
    } catch {
      failure(true);
      if (ticket === pending.current) {
        dbState.current = list;
        setLibrary(list);
      }
      return false;
    }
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
      resize(Math.min(window.innerWidth / 1440, window.innerHeight / 900));
    }
    const sync = (event) => {
      serial++;
      pos.current = null;
      const hash = location.hash;
      const before = new URL(event.oldURL).hash;
      const entering =
        (!before || before === "#home") && hash.startsWith("#detail/");
      const leaving =
        before.startsWith("#detail/") && (!hash || hash === "#home");
      // Capture before React unmounts the turntable. Every home entry point
      // goes through this route, including search and the thumbnail shelf.
      setEntry(entering ? captureEntrance() : null);
      if (
        leaving &&
        !document.querySelector(".revealing") &&
        document.startViewTransition &&
        !document.hidden &&
        !matchMedia(motionQuery).matches
      ) {
        document.startViewTransition(() => {
          if (location.hash === hash) flushSync(() => routeTo(hash));
        });
      } else routeTo(hash);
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
  /** @param {ReturnType<typeof seed>[number]} target
   * @param {{outfit?: number, activate?: string, enter?: boolean}} [options] */
  const choose = async (target, { outfit, activate, enter } = {}) => {
    const request = ++serial;
    let updated = target;
    if (activate) updated = { ...target, era: activate };
    if (outfit != null) updated = changeEra(updated, { look: outfit });
    const onShelf = page === "home" && !enter;
    const l = onShelf
      ? homeLook(updated)
      : stageLook(updated.looks[period(updated).look]);
    const rotation = onShelf && rotationSet(updated.id, l);
    const image = rotation ? drawing(rotation, 0).src : l.image;
    try {
      await Promise.all(
        [l.scene, image, updated.cover].filter(Boolean).map(async (src) => {
          let img = new Image();
          img.src = src;
          try {
            await img.decode();
          } catch (e) {
            if (!rotation || src !== image) throw e;
            img.src = l.image;
            await img.decode();
          }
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
    if (updated !== target && !(await update(updated))) return;
    if (request !== serial) return;
    focusOn(target.id);
    if (enter) go("detail", target.id);
  };
  function cycle(delta) {
    if (page === "home") {
      let next = clamp((pos.current ?? all.indexOf(c)) + delta, all.length);
      pos.current = next;
      choose(all[next]);
    } else if (page === "detail" && c.looks.length > 1) {
      const slots = wardrobe(c);
      const next = clamp(
        (pos.current ?? slots.indexOf(era.look)) + delta,
        slots.length,
      );
      pos.current = next;
      choose(c, { outfit: slots[next] });
    }
  }
  useEffect(() => {
    function keys(e) {
      if (
        entry ||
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
              ? "library"
              : page === "library"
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
        entry,
        finishEntry,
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
          "--scale": mode ? scale : 1,
        }}
      >
        <div className={mode ? "canvas" : "pages"}>
          <Screen
            key={
              page +
              (page === "home" || page === "detail" || page === "view"
                ? ""
                : (id || "") +
                  (page === "chat"
                    ? c.era
                    : page === "idea" || page === "edit"
                      ? arg || ""
                      : ""))
            }
          />
        </div>
        {conflict && (
          <Modal title="已保留两个版本" close={() => setConflict(null)}>
            <p>
              另一个标签页也修改了同一份资料。本次修改已保存，先前的版本另存为「
              {profile(conflict).name}」，可以在角色库中查看。
            </p>
            <button
              className="btn primary"
              onClick={() => {
                go("detail", conflict.id);
                setConflict(null);
              }}
            >
              查看副本
            </button>
          </Modal>
        )}
        {message && (
          <div role="status" className="toast">
            {message.m}
            {message.action && (
              <button
                onClick={() => {
                  setMessage(null);
                  message.action();
                }}
              >
                查看写入处 <span>↗</span>
              </button>
            )}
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
    const { list: initial } = await commitLibrary(request.result, (stored) => ({
      list: withCostumes(stored ? withSampleArt(stored) : seed()),
    }));
    root.render(<App initial={initial} />);
  } catch {
    fail();
  }
};
