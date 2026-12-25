"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import portrait from "@/assets/maleek.webp";
import { useReducedMotion } from "@/hooks/use-media";
import { useSite } from "@/hooks/use-site";
import { InstantCamera, PHOTO_WAITING, type PhotoPhase } from "./instant-camera";
import styles from "./InstantPhoto.module.css";

const HINT: Record<PhotoPhase, string> = {
  waiting: "Printing your photo",
  printing: "Printing your photo",
  developing: "Drag the photo and shake it to develop it faster",
  done: "Drag it around, it springs back",
};

export function InstantPhoto() {
  const { inside, opensIn } = useSite();
  const still = useReducedMotion();
  const [photo, setPhoto] = useState(PHOTO_WAITING);
  const [held, setHeld] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const keyRef = useRef<HTMLDivElement>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLImageElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const actionRef = useRef<HTMLButtonElement>(null);
  const camera = useRef<InstantCamera | null>(null);

  useEffect(() => {
    const parts = {
      stage: stageRef.current,
      body: bodyRef.current,
      key: keyRef.current,
      print: printRef.current,
      photo: photoRef.current,
      veil: veilRef.current,
    };
    const { stage, body, key, print, photo: image, veil } = parts;
    if (!stage || !body || !key || !print || !image || !veil) return;
    const engine = new InstantCamera({ stage, body, key, print, photo: image, veil }, setPhoto);
    camera.current = engine;
    return () => {
      engine.destroy();
      camera.current = null;
    };
  }, []);

  useEffect(() => {
    if (still) camera.current?.finish(0);
    else if (inside) camera.current?.takeFirst(opensIn);
    else camera.current?.reset();
  }, [inside, opensIn, still]);

  const busy = photo.phase === "waiting" || photo.phase === "printing";
  const letGo = () => {
    camera.current?.drop();
    setHeld(false);
  };

  return (
    <div className={styles.side}>
      <div ref={stageRef} className={styles.stage}>
        <div ref={bodyRef} aria-hidden="true" className={styles.body}>
          <div ref={keyRef} className={styles.key} />
          <div className={styles.slot} />
        </div>
        <div aria-hidden="true" className={styles.lip} />
        <div className={styles.outlet} data-free={photo.free || undefined}>
          <div
            ref={printRef}
            className={styles.print}
            data-held={held || undefined}
            onPointerDown={(event) => {
              if (still || !camera.current?.grab(event.pointerId, event.clientX, event.clientY)) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              setHeld(true);
            }}
            onPointerMove={(event) =>
              camera.current?.move(event.pointerId, event.clientX, event.clientY)
            }
            onPointerUp={letGo}
            onPointerCancel={letGo}
          >
            <div className={styles.frame}>
              <Image ref={photoRef} src={portrait} alt="Maleek Taiwo" draggable={false} priority />
              <div ref={veilRef} aria-hidden="true" className={styles.veil} />
            </div>
            <p className={styles.caption} data-shown={photo.captioned || undefined}>
              Maleek, Lagos
            </p>
          </div>
        </div>
      </div>
      <div className={styles.controls}>
        <div className={styles.buttons}>
          <button
            ref={actionRef}
            type="button"
            className={styles.action}
            aria-disabled={busy}
            onClick={() => {
              if (photo.phase === "done") camera.current?.retake();
              else camera.current?.shake();
            }}
          >
            {photo.phase === "done" ? "Take another" : "Shake it"}
          </button>
          {photo.phase === "developing" && (
            <button
              type="button"
              className={styles.skip}
              onClick={() => {
                camera.current?.finish();
                actionRef.current?.focus({ preventScroll: true });
              }}
            >
              Skip
            </button>
          )}
        </div>
        <p aria-live="polite" className={styles.hint}>
          {HINT[photo.phase]}
        </p>
      </div>
    </div>
  );
}
