import React, { useState, useEffect, useRef } from "react";
import { save, read, dbRequest } from "./Common";
import { uid } from "./model";

// Give each tab its own draft so parallel editing cannot discard another draft.
const scope = sessionStorage.getItem("oc.drafts") || uid();
sessionStorage.setItem("oc.drafts", scope);
export function useDraft(id, initial) {
  const key = "draft:" + scope + ":" + id;
  const [value, setValue] = useState(initial),
    [status, statusTo] = useState("loading");
  const current = useRef(initial),
    serial = useRef(0);
  useEffect(() => {
    let active = true;
    read(key).then(
      (saved) => {
        if (!active) return;
        if (saved) {
          current.current = saved;
          setValue(saved);
        }
        statusTo(saved ? "restored" : "empty");
      },
      () => {
        if (active) statusTo("error");
      },
    );
    return () => {
      active = false;
    };
  }, [key]);
  function patch(fields) {
    const delta =
      typeof fields === "function" ? fields(current.current) : fields;
    const next = { ...current.current, ...delta };
    current.current = next;
    setValue(next);
    const ticket = ++serial.current;
    statusTo("saving");
    save(key, next).then(
      () => {
        if (ticket === serial.current) statusTo("saved");
      },
      () => {
        if (ticket === serial.current) statusTo("error");
      },
    );
  }
  // The caller can commit the remaining draft in the same transaction as a
  // character revision. Publish the new draft to React only after success.
  function stage(fields) {
    const value = { ...current.current, ...fields };
    return {
      key,
      value,
      accept() {
        ++serial.current;
        current.current = value;
        setValue(value);
        statusTo("saved");
      },
    };
  }
  function clear() {
    ++serial.current;
    const tx = dbRequest.result.transaction("app", "readwrite");
    tx.objectStore("app").delete(key);
    tx.onabort = () => statusTo("error");
    current.current = initial;
    setValue(initial);
    statusTo("empty");
  }
  const note =
    status === "error"
      ? "草稿无法暂存，请及时保存"
      : status === "restored"
        ? "已恢复本页草稿"
        : status === "saved"
          ? "草稿已暂存"
          : status === "saving"
            ? "正在暂存…"
            : "";
  return {
    value,
    patch,
    stage,
    clear,
    loading: status === "loading",
    notice: note && (
      <div className="draftNotice">
        <span role="status">{note}</span>
        <button
          type="button"
          onClick={() => {
            if (window.confirm("舍弃本页未保存的修改？")) clear();
          }}
        >
          舍弃草稿
        </button>
      </div>
    ),
  };
}
