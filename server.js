const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(express.static(__dirname));

app.get("/api/stanze", (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.json(new Array());
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("Server gioco attivo sulla porta " + PORT));
