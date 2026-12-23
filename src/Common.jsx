import React, {
  useState,
  useEffect,
  useRef,
  useContext,
  createContext,
} from "react";
import {
  X,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
} from "lucide-react";
import { svg, profile } from "./model";
export const dbRequest = indexedDB.open("ocverse-v2-demo", 1);
dbRequest.onupgradeneeded = () => dbRequest.result.createObjectStore("app");
export const context = createContext(null);
export const useApp = () => useContext(context);
export const go = (page = "home", id = "", arg = "") => {
  location.hash = [page, id, arg].filter(Boolean).join("/");
  if (page === "view") history.replaceState({ fromApp: true }, "");
};
function save(key, data) {
  return new Promise((ok, no) => {
    const tx = dbRequest.result.transaction("app", "readwrite");
    tx.objectStore("app").put(data, key);
    tx.oncomplete = ok;
    tx.onabort = () => no(tx.error);
  });
}
export function read(key) {
  return new Promise((ok, no) => {
    const req = dbRequest.result.transaction("app").objectStore("app").get(key);
    req.onsuccess = () => ok(req.result);
    req.onerror = () => no(req.error);
  });
}
export { save };
function Constellation({ name }) {
  const seed = Array.from(name).reduce(
    (n, c) => (Math.imul(n, 31) + c.codePointAt(0)) >>> 0,
    13,
  );
  const points = Array.from({ length: 7 }, (_, i) => {
    const angle = (i * 2 * Math.PI) / 7 + ((seed % 180) * Math.PI) / 180;
    const radius = 30 + ((seed >>> (i * 3)) % 11);
    return [50 + Math.cos(angle) * radius, 50 + Math.sin(angle) * radius];
  });
  return (
    <span className="monogram" style={{ "--tint": (seed * 137) % 360 }}>
      <svg aria-hidden="true" viewBox="0 0 100 100" fill="none">
        <circle
          cx="50"
          cy="50"
          r="42"
          stroke="currentColor"
          strokeWidth=".22"
        />
        <circle
          cx="50"
          cy="50"
          r="46"
          stroke="currentColor"
          strokeDasharray=".4 3"
          strokeWidth=".5"
        />
        <polyline
          points={points.join(" ")}
          stroke="currentColor"
          strokeWidth=".4"
        />
        {points.map(([x, y], i) => (
          <path
            key={i}
            transform={
              "translate(" +
              x +
              " " +
              y +
              ") scale(" +
              (i % 3 === 0 ? 1.3 : 0.6) +
              ")"
            }
            d="M0-3 Q.3-.4 2.6 0 Q.3.4 0 3 Q-.3.4-2.6 0 Q-.3-.4 0-3"
            fill="currentColor"
          />
        ))}
      </svg>
      <b>{Array.from(name)[0] || "✦"}</b>
    </span>
  );
}
export function Art({ src, tile = null, alt = "", className = "", ...rest }) {
  return (
    <span className={"art " + className} {...rest}>
      {src ? (
        <img
          draggable="false"
          decoding="async"
          src={src}
          alt={alt}
          style={
            tile == null
              ? undefined
              : {
                  width: "333.33%",
                  height: "233.92%",
                  left: -5.56 - 111.11 * (tile % 3) + "%",
                  top: (tile >= 3 ? -118.6 : -1.64) + "%",
                }
          }
        />
      ) : (
        <Constellation name={alt} />
      )}
    </span>
  );
}
export function Avatar({ who, className = "" }) {
  return (
    <Art
      src={who.cover}
      tile={who.tile}
      alt={profile(who).name}
      className={"avatar " + who.id + " " + className}
    />
  );
}
export function Upload({ onChange, children, className = "btn" }) {
  const ref = useRef(null),
    { toast } = useApp();
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => ref.current.click()}
      >
        {children || (
          <>
            <ImagePlus size={18} />
            上传图片
          </>
        )}
      </button>
      <input
        hidden
        type="file"
        accept="image/png,image/jpeg,image/webp,image/avif"
        ref={ref}
        onChange={async (e) => {
          let file = e.target.files[0];
          e.target.value = "";
          if (!file) return;
          if (
            !/^image\/(png|jpeg|webp|avif)$/.test(file.type) ||
            file.size > 8 * 1024 * 1024
          )
            return toast("请选择不超过 8 MB 的 PNG、JPEG、AVIF 或 WebP 图片");
          let reader = new FileReader();
          reader.onload = async () => {
            try {
              let pic = new Image();
              if (typeof reader.result !== "string") throw Error("无效图片");
              pic.src = reader.result;
              await pic.decode();
              onChange(reader.result);
            } catch {
              toast("无法读取这张图片");
            }
          };
          reader.readAsDataURL(file);
        }}
      />
    </>
  );
}
export function Modal({ title, close, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={wide ? "wide" : ""}
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="dialogBody">
        <div className="line">
          <h2>{title}</h2>
          <button
            className="round"
            type="button"
            aria-label="关闭"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Page({
  title,
  action = null,
  children,
  back = "detail",
  hide = false,
}) {
  const { c, d, open } = useApp();
  return (
    <main className="page">
      <div className="top line">
        <button className="btn" onClick={() => open(back)}>
          <ArrowLeft size={19} />
          {back === "home"
            ? "我的角色"
            : back === "ideas"
              ? "返回画布"
              : back === "library"
                ? "返回灵感列表"
                : back === "eras"
                  ? "返回时期"
                  : "返回档案"}
        </button>
        {!hide && (
          <button className="who" onClick={() => open("detail")}>
            <Avatar who={c} />
            {d.name}
          </button>
        )}
      </div>
      <div className="content">
        <header className="line">
          <h1>{title}</h1>
          {action}
        </header>
        {children}
      </div>
    </main>
  );
}
export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    >
      <img src={checked ? svg.on : svg.off} alt="" />
    </button>
  );
}
export function Arrows({ onMove }) {
  return [-1, 1].map((delta, i) => (
    <button
      key={delta}
      type="button"
      className={"round arrow " + (i ? "next" : "prev")}
      aria-label={i ? "下一张" : "上一张"}
      onClick={() => onMove(delta)}
    >
      {i ? <ChevronRight /> : <ChevronLeft />}
    </button>
  ));
}
