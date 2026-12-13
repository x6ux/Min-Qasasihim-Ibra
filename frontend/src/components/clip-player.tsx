import React from "react";
import { Platform } from "react-native";
import { WebView } from "react-native-webview";

// YouTube embed: <iframe> on web, WebView on native.
export default function ClipPlayer({ uri }: { uri: string }) {
  if (Platform.OS === "web") {
    return React.createElement("iframe", {
      src: uri,
      title: "video",
      style: { width: "100%", height: "100%", border: 0 },
      allow: "accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen",
      allowFullScreen: true,
      referrerPolicy: "strict-origin-when-cross-origin",
    });
  }
  return <WebView source={{ uri }} allowsFullscreenVideo javaScriptEnabled />;
}
