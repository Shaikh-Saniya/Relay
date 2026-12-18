
"use client";

import { useEffect, useRef, useState } from "react";

export default function VoiceRecorder({ onSend, onCancel, disabled }) {
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);

  const [recording, setRecording] = useState(false);
  const [audioFile, setAudioFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());

      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const startRecording = async () => {
    try {
      setError("");

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Microphone recording is not supported.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true
      });

      streamRef.current = stream;

      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4"
      ].find((type) => MediaRecorder.isTypeSupported(type));

      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined
      );

      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm"
        });

        const extension = blob.type.includes("mp4") ? "mp4" : "webm";

        const file = new File(
          [blob],
          `voice-message-${Date.now()}.${extension}`,
          { type: blob.type }
        );

        setAudioFile(file);
        setAudioUrl(URL.createObjectURL(file));
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
      };

      recorder.start();
      setRecording(true);
    } catch (err) {
      setError(err.message || "Unable to access microphone.");
      streamRef.current?.getTracks().forEach((track) => track.stop());
    }
  };

  const stopRecording = () => {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
  };

  const discardRecording = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);

    setAudioUrl("");
    setAudioFile(null);
    setSeconds(0);
    chunksRef.current = [];
  };

  useEffect(() => {
    if (!recording) return;

    const interval = setInterval(() => {
      setSeconds((value) => value + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [recording]);

  const handleSend = async () => {
    if (!audioFile || sending) return;

    try {
      setSending(true);
      await onSend(audioFile);
      discardRecording();
      onCancel();
    } catch (err) {
      setError(err.message || "Unable to send recording.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[#333] bg-[#191919] p-4">
      {error && <p className="text-sm text-red-400">{error}</p>}

      {!audioFile && !recording && (
        <button
          type="button"
          disabled={disabled}
          onClick={startRecording}
          className="rounded-lg bg-red-600 px-4 py-3 text-sm font-semibold disabled:opacity-50"
        >
          🎙 Start recording
        </button>
      )}

      {recording && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-red-400">
            ● Recording {Math.floor(seconds / 60)}:
            {String(seconds % 60).padStart(2, "0")}
          </span>

          <button
            type="button"
            onClick={stopRecording}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm"
          >
            Stop
          </button>
        </div>
      )}

      {audioUrl && (
        <>
          <audio src={audioUrl} controls className="w-full" />

          <div className="flex gap-2">
            <button
              type="button"
              onClick={discardRecording}
              className="flex-1 rounded-lg bg-[#303030] px-3 py-2 text-sm"
            >
              Discard
            </button>

            <button
              type="button"
              disabled={sending}
              onClick={handleSend}
              className="flex-1 rounded-lg bg-green-600 px-3 py-2 text-sm disabled:opacity-50"
            >
              {sending ? "Sending..." : "Send voice"}
            </button>
          </div>
        </>
      )}

      <button
        type="button"
        onClick={onCancel}
        className="text-xs text-gray-400"
      >
        Close
      </button>
    </div>
  );
}
