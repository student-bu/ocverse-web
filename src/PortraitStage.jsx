import React, { useEffect, useRef, useState } from "react";
import { Waves, Film, Upload, Trash2, RotateCcw, Play } from "lucide-react";
import { Modal, useApp } from "./Common";
import { uid } from "./model";
import { useVisible, useReducedMotion } from "./motion";
import { transparentFrame, attachPerformance } from "./portraitMedia";
import { skinFor } from "./showcase";
import { StopMotion } from "./StopMotion";
import { frameSet } from "./frameSets";
import { mountRig, poseFor } from "./portraitRig";
import { useCutout } from "./Cutout";

function useSource(video) {
  const [local, set] = useState(null);
  useEffect(() => {
    if (!video?.file) return;
    const src = URL.createObjectURL(video.file);
    set({ video, src });
    return () => URL.revokeObjectURL(src);
  }, [video]);
  return typeof video === "string"
    ? video
    : local?.video === video
      ? local?.src
      : null;
}

function Slot({ title, clip, change, validate, disabled }) {
  const ref = useRef(null),
    input = useRef(null),
    src = useSource(clip),
    visible = useVisible();
  const [error, warn] = useState("");
  useEffect(() => {
    if (!visible) ref.current?.pause();
  }, [visible]);
  function pick(file) {
    warn("");
    validate(!file);
    change(file ? { id: uid(), file } : null);
  }
  return (
    <section className="take">
      <h3>{title}</h3>
      {src ? (
        <video
          key={src}
          ref={ref}
          src={src}
          controls
          muted
          playsInline
          preload="auto"
          onLoadedData={(e) => {
            const ok = e.currentTarget.videoWidth > 0;
            validate(ok);
            if (!ok) warn("视频没有画面");
          }}
          onError={() => {
            validate(false);
            warn("请更换可播放的视频");
          }}
        />
      ) : (
        <div>
          <Film size={23} />
        </div>
      )}
      <input
        ref={input}
        type="file"
        hidden
        aria-label={title}
        accept="video/mp4,video/webm,.mp4,.webm"
        onChange={(e) => {
          const file = e.currentTarget.files[0];
          e.currentTarget.value = "";
          if (!file) return;
          if (
            !/^video\/(mp4|webm)$/.test(file.type) &&
            !(/\.(mp4|webm)$/i.test(file.name) && !file.type)
          )
            return warn("请选择 MP4 或 WebM");
          pick(file);
        }}
      />
      <div className="line">
        <button
          className="btn"
          disabled={disabled}
          onClick={() => input.current.click()}
        >
          <Upload size={15} />
          {clip ? "更换" : "选择视频"}
        </button>
        {clip && (
          <button
            title="移除"
            aria-label={"移除" + title}
            disabled={disabled}
            onClick={() => pick(null)}
          >
            <Trash2 size={17} />
          </button>
        )}
      </div>
      {error && <small role="alert">{error}</small>}
    </section>
  );
}
function VideoSettings({ close }) {
  const { c, look, era, update, toast } = useApp();
  const [intro, setIntro] = useState(look.introVideoUrl),
    [idle, setIdle] = useState(look.idleVideoUrl || look.video);
  const [first, okFirst] = useState(!intro),
    [second, okSecond] = useState(!idle),
    [saving, busy] = useState(false);
  async function commit() {
    busy(true);
    if (await update(attachPerformance(c, era.look, intro, idle))) {
      toast("当前形象的动作已保存");
      close(true);
    } else busy(false);
  }
  return (
    <Modal
      title="形象微视频"
      close={() => {
        if (!saving) close(false);
      }}
    >
      <div className="clipForm">
        <small>
          {look.title} · 支持 MP4 和
          WebM。出场播放一次，待机自动循环。单段循环视频放在待机栏，透明 WebM
          可保留场景。
        </small>
        <div className="takes">
          <Slot
            title="出场动作"
            clip={intro}
            change={setIntro}
            validate={okFirst}
            disabled={saving}
          />
          <Slot
            title="待机循环"
            clip={idle}
            change={setIdle}
            validate={okSecond}
            disabled={saving}
          />
        </div>
        <button
          className="btn primary"
          disabled={saving || !first || !second}
          onClick={commit}
        >
          <Play size={16} />
          保存并播放
        </button>
      </div>
    </Modal>
  );
}

// Both decoders are mounted before entrance. Hold the last displayed frame
// until the other decoder has presented its first frame.
function Take({
  video,
  active,
  running,
  loop,
  onFrame,
  onDone,
  onFail,
  shown,
}) {
  const ref = useRef(null),
    src = useSource(video);
  const [alpha, setAlpha] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !src || !active || !running || document.hidden) return;
    let cancelled = false,
      callback;
    const first = () => {
      if (cancelled || document.hidden || el.paused) return;
      setAlpha(transparentFrame(el));
      onFrame();
    };
    el.play()
      .then(() => {
        if (cancelled) return;
        if (el.requestVideoFrameCallback)
          callback = el.requestVideoFrameCallback(first);
        else first();
      })
      .catch((err) => {
        if (!cancelled && err.name !== "AbortError") onFail();
      });
    return () => {
      cancelled = true;
      if (callback != null) el.cancelVideoFrameCallback(callback);
      el.pause();
    };
  }, [active, running, src]);
  if (!src) return null;
  return (
    <div
      className={
        "portraitVideo" +
        (shown ? " playing" : "") +
        (alpha ? " cutoutClip" : "")
      }
      aria-hidden="true"
    >
      <video
        ref={ref}
        src={src}
        preload="auto"
        muted
        playsInline
        loop={loop}
        disablePictureInPicture
        onEnded={onDone}
        onError={onFail}
      />
    </div>
  );
}

function Performance({ running, entering }) {
  const { c, look, toast } = useApp();
  const intro = look.introVideoUrl,
    idle = look.idleVideoUrl || look.video;
  const [phase, step] = useState(intro ? "intro" : idle ? "idle" : "gesture"),
    [shown, show] = useState("");
  const [broken, fail] = useState({ intro: false, idle: false });
  const valid = useCutout(look.image);
  const actor = useRef(null),
    canvas = useRef(null),
    timer = useRef(0);
  const rig = poseFor(c.id, look.image);
  function next() {
    step(idle && !broken.idle ? "idle" : "rest");
  }
  function failed(key) {
    fail((old) => ({ ...old, [key]: true }));
    toast("视频无法解码，已保留可用的动作和原画");
  }
  useEffect(() => {
    if (phase === "intro" && broken.intro)
      step(idle && !broken.idle ? "idle" : "gesture");
    if (phase === "idle" && broken.idle) step(intro ? "rest" : "gesture");
  }, [phase, broken, idle, intro]);
  const simulation = phase === "gesture" || phase === "rest";
  useEffect(() => {
    if (entering || !simulation || !valid) return;
    const el = canvas.current,
      holder = actor.current;
    const img = holder
      .closest(".portraitPlane")
      .querySelector(".actor:not(.fading)");
    if (!img) return;
    let stopped = false,
      dispose;
    img
      .decode()
      .then(() => {
        if (stopped) return;
        const scale = Math.min(
          img.offsetWidth / img.naturalWidth,
          img.offsetHeight / img.naturalHeight,
        );
        const w = img.naturalWidth * scale,
          h = img.naturalHeight * scale;
        const x = img.offsetLeft + (img.offsetWidth - w) / 2,
          y =
            img.offsetTop +
            (img.offsetHeight - h) *
              (look.fit === "full" ? 1 : (look.focus ?? 20) / 100);
        const density = Math.min(1.5, window.devicePixelRatio);
        el.width = Math.round(1.52 * w * density);
        el.height = Math.round(1.2 * h * density);
        Object.assign(el.style, {
          width: w * 1.52 + "px",
          height: h * 1.2 + "px",
          left: x - w * 0.26 + "px",
          top: y - h * 0.1 + "px",
        });
        const side = rig.hand[0] < 0.5 ? -1 : 1;
        const arc = Math.abs(rig.hand[0] - 0.5) < 0.1 ? 0.13 : 0.72;
        holder.style.setProperty(
          "--palmX",
          x + w * (rig.hand[0] + side * arc * rig.reach) + "px",
        );
        holder.style.setProperty(
          "--palmY",
          y + h * (rig.hand[1] - rig.reach) + "px",
        );
        const engine = mountRig(el, img, rig, look.tone);
        if (!engine) return;
        dispose = engine.dispose;
        timer.current = phase === "rest" ? 2.8 : 0;
        engine.draw(timer.current);
        renderer.current = engine;
        show("rig");
      })
      .catch(() => {
        if (!stopped) show("");
      });
    return () => {
      stopped = true;
      renderer.current = null;
      dispose?.();
    };
  }, [valid, entering, simulation, look.image]);
  const renderer = useRef(null);
  useEffect(() => {
    if (!running || shown !== "rig") return;
    let frame,
      previous = performance.now();
    function draw(now) {
      if (document.hidden) return;
      timer.current += Math.min(0.06, (now - previous) / 1000);
      previous = now;
      renderer.current?.draw(timer.current);
      if (phase === "gesture" && timer.current >= 2.65) step("rest");
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [running, shown, phase]);
  const visible = shown === "rig";
  return (
    <div
      className={"performance" + (running ? "" : " suspended")}
      data-phase={
        entering
          ? "landing"
          : phase === "gesture"
            ? "intro"
            : phase === "rest"
              ? "idle"
              : phase
      }
      aria-hidden="true"
    >
      {intro && !broken.intro && (
        <Take
          video={intro}
          active={phase === "intro"}
          running={running}
          loop={false}
          shown={shown === "intro"}
          onFrame={() => show("intro")}
          onDone={next}
          onFail={() => failed("intro")}
        />
      )}
      {idle && !broken.idle && (
        <Take
          video={idle}
          active={phase === "idle"}
          running={running}
          loop={true}
          shown={shown === "idle"}
          onFrame={() => show("idle")}
          onDone={() => {}}
          onFail={() => failed("idle")}
        />
      )}
      {simulation && valid && (
        <div
          ref={actor}
          className={
            "puppet" +
            (visible ? " playing" : "") +
            (visible && phase === "gesture" ? " performing" : "")
          }
        >
          <canvas ref={canvas} />
          {visible && phase === "gesture" && (
            <div className={"spell spell-" + c.id}>
              <svg
                className="castTrail"
                aria-hidden="true"
                viewBox="-325 -210 650 390"
                fill="none"
              >
                <path
                  pathLength="1"
                  d="M0 0 C-88 120 283 56 241 -51 C198 -158 -266 -68 -202 20 C-163 76 85 33 133 -146"
                />
                <path
                  pathLength="1"
                  d="M0 0 C68 -72 -167 -110 -201 6 C-233 102 238 58 264 -28"
                />
              </svg>
              <div className="seal">{rig.sign}</div>
              {Array.from({ length: 18 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    "--ray": i * 137.51 + "deg",
                    "--reach": 58 + ((i * 67) % 112) + "px",
                    "--delay": 0.62 + i * 0.022 + "s",
                  }}
                >
                  {i % 4 === 0 ? rig.sign : "✦"}
                </i>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const dust = Array.from({ length: 21 }, (_, i) => ({
  left: ((i * 43) % 98) + "%",
  top: ((i * 67) % 95) + 4 + "%",
  width: (i % 4) + 1 + "px",
  animationDuration: 7 + (i % 6) + "s",
  animationDelay: -i * 1.71 + "s",
}));
export function PortraitStage({ children, entering }) {
  const { look, c, era } = useApp();
  const reduced = useReducedMotion(),
    visible = useVisible();
  const [live, toggle] = useState(true),
    [edit, manage] = useState(false),
    [serial, replay] = useState(0);
  const skin = skinFor(look);
  const stillOnly =
    skin && !look.introVideoUrl && !look.idleVideoUrl && !look.video;
  const motion = live && !reduced && !stillOnly,
    run = visible && !edit && !entering && motion;
  const key = c.id + "-" + era.look + "-" + serial;
  const [failedSet, markFailed] = useState(null);
  const base = frameSet(c.id, look);
  const useFrames =
    base &&
    failedSet !== base &&
    !look.introVideoUrl &&
    !look.idleVideoUrl &&
    !look.video;
  function restart() {
    toggle(true);
    replay((n) => n + 1);
  }
  const fx = motion && !entering && look.image && !useFrames;
  return (
    <>
      {fx && (
        <div
          aria-hidden="true"
          className={"sunshafts" + (run ? "" : " resting")}
        />
      )}
      <div className="portraitPlane">
        <div className="stillArtwork">{children}</div>
        {motion &&
          (useFrames ? (
            <StopMotion
              base={base}
              key={base}
              serial={serial}
              running={run}
              entering={entering}
              onFailed={() => markFailed(base)}
            />
          ) : (
            <Performance key={key} running={run} entering={entering} />
          ))}
      </div>
      {fx && (
        <div aria-hidden="true" className={"airDust" + (run ? "" : " resting")}>
          {dust.map((style, i) => (
            <i key={i} style={style} />
          ))}
        </div>
      )}
      <div className="portraitSwitch" role="group" aria-label="立绘展示">
        {stillOnly ? (
          <span className="skinCaption">✦　{look.title}</span>
        ) : (
          <>
            <button
              title={
                reduced
                  ? "系统已开启减少动态效果"
                  : useFrames
                    ? "播放五帧定格动画"
                    : "播放出场与待机"
              }
              aria-pressed={motion}
              disabled={reduced}
              onClick={() => toggle(true)}
            >
              <Waves size={16} />
              {useFrames ? "定格动作" : "动态立绘"}
            </button>
            <button
              aria-pressed={!motion}
              onClick={() => toggle(false)}
              title="静态原画"
            >
              静态原画
            </button>
            <button
              title="重播完整出场"
              aria-label="重播完整出场"
              disabled={
                reduced ||
                (!look.image &&
                  !look.introVideoUrl &&
                  !look.idleVideoUrl &&
                  !look.video)
              }
              onClick={restart}
            >
              <RotateCcw size={15} />
            </button>
          </>
        )}
        <button
          aria-label="设置形象微视频"
          title="设置形象微视频"
          onClick={() => manage(true)}
        >
          <Film size={16} />
        </button>
      </div>
      {edit && (
        <VideoSettings
          key={key}
          close={(saved) => {
            manage(false);
            if (saved) restart();
          }}
        />
      )}
    </>
  );
}
