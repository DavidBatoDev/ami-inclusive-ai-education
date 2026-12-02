import { useEffect, useRef, useState } from "react";
import { updateSettings } from "../store/settings";
import { toast } from "../ui";

/**
 * Settings > Green Screen: shows the webcam behind the (transparent) workspace so the program can be
 * filmed over the presenter. Without a camera it falls back to a solid chroma-key green.
 */
export function GreenScreen() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    const media = navigator.mediaDevices;
    if (!media?.getUserMedia) {
      toast("No camera is available, so a green background is used instead.");
      return;
    }
    media
      .getUserMedia({ video: { facingMode: "user" }, audio: false })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        const video = videoRef.current;
        if (video) {
          video.srcObject = s;
          void video.play().catch(() => undefined);
        }
        setLive(true);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const denied = err instanceof DOMException && (err.name === "NotAllowedError" || err.name === "SecurityError");
        if (denied) {
          toast("Camera access was blocked. Green Screen is off.", "warning");
          updateSettings({ greenScreen: false });
        } else {
          toast("No camera is available, so a green background is used instead.");
        }
      });
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
      const video = videoRef.current;
      if (video) video.srcObject = null;
    };
  }, []);

  return (
    <div className="mc-greenscreen" aria-hidden="true">
      <video ref={videoRef} className="mc-greenscreen__video" muted playsInline hidden={!live} />
    </div>
  );
}
