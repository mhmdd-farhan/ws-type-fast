const WebSocket = require("ws");
const express = require("express");
const app = express();

const server = app.listen(process.env.PORT || 3000, () =>
  console.log("WS running on 3000")
);

const wss = new WebSocket.Server({ server });

const rooms = {};

function generateText() {
  const words = [
    "programming",
    "adalah",
    "kemampuan",
    "penting",
    "dalam",
    "dunia",
    "teknologi",
    "yang",
    "membantu",
    "kita",
    "membangun",
    "aplikasi",
    "modern",
    "secara",
    "efisien",
  ];
  return Array.from(
    { length: 45 },
    () => words[Math.floor(Math.random() * words.length)]
  ).join(" ");
}

function calculateScore(text, typed, time) {
  let correct = 0;
  for (let i = 0; i < text.length; i++) {
    if (typed[i] === text[i]) correct++;
  }

  const accuracy = (correct / text.length) * 100;
  const wpm = typed.length / 5 / (time / 60);

  return {
    accuracy,
    wpm,
    score: accuracy * 0.6 + wpm * 0.4,
  };
}

wss.on("connection", (ws) => {
  ws.on("message", (msg) => {
    const data = JSON.parse(msg);

    if (data.type === "join") {
      ws.name = data.name;
      ws.room = data.room;

      if (!rooms[data.room]) {
        rooms[data.room] = {
          text: generateText(),
          players: [],
        };
      }

      rooms[data.room].players.push(ws);

      ws.send(
        JSON.stringify({
          type: "text",
          text: rooms[data.room].text,
        })
      );
    }

    if (data.type === "submit") {
      const room = rooms[ws.room];
      const result = calculateScore(room.text, data.typed, data.time);

      ws.result = { ...result, time: data.time };

      if (room.players.every((p) => p.result)) {
        room.players.sort(
          (a, b) =>
            b.result.score - a.result.score || a.result.time - b.result.time
        );

        room.players[0].send(
          JSON.stringify({
            type: "result",
            message: "🏆 Kamu MENANG!",
          })
        );

        room.players.slice(1).forEach((p) =>
          p.send(
            JSON.stringify({
              type: "result",
              message: "❌ Kamu kalah",
            })
          )
        );
      }
    }
  });
});
