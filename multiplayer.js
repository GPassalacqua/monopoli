let mqttClient = null;
let isHost = false;
let isOnline = false;
let myPlayerId = 0;
let currentRoomCode = "";
let lobbyPlayers = [];

function generateRoomCode() {
    return "SPQR-" + Math.floor(1000 + Math.random() * 9000);
}

function connectToBroker(roomCode, onConnected, onMessage) {
    const statusEl = document.getElementById("lobby-status");
    if (typeof mqtt === "undefined") {
        statusEl.innerText = "Errore: libreria MQTT non caricata in index.html.";
        return;
    }

    if (mqttClient) mqttClient.end(true);
    const proto = "wss://";
    const host = ["broker", "hivemq", "com"].join(".");
    const portPath = ":8884/mqtt";
    mqttClient = mqtt.connect(proto + host + portPath);

    mqttClient.on("connect", () => {
        mqttClient.subscribe("spqropoli/room/" + roomCode, (err) => {
            if (!err) onConnected();
        });
    });

    mqttClient.on("message", (topic, payload) => {
        try {
            const msg = JSON.parse(payload.toString());
            onMessage(msg);
        } catch (e) {}
    });

    mqttClient.on("error", () => {
        statusEl.innerText = "Errore di connessione al server. Riprova.";
    });
}

function sendRoomMessage(payload) {
    if (!mqttClient || !currentRoomCode) return;
    mqttClient.publish("spqropoli/room/" + currentRoomCode, JSON.stringify(payload));
}

function hostOnlineGame() {
    const name = document.getElementById("online-player-name").value.trim() || "Cesare";
    currentRoomCode = generateRoomCode();
    isHost = true;
    isOnline = true;
    myPlayerId = 0;
    lobbyPlayers = [name];

    const statusEl = document.getElementById("lobby-status");
    statusEl.innerText = "Apertura stanza in corso...";

    connectToBroker(currentRoomCode, () => {
        statusEl.innerHTML = `Codice Stanza: <strong style="font-size:20px; color:#fff; background:#1565c0; padding:2px 8px; border-radius:4px;">${currentRoomCode}</strong><br><span style="font-size:12px;">In attesa di giocatori... (${lobbyPlayers.join(", ")})</span>`;
    }, (msg) => {
        if (msg.type === "join") {
            if (lobbyPlayers.length >= 4 || lobbyPlayers.includes(msg.name)) return;
            lobbyPlayers.push(msg.name);
            statusEl.innerHTML = `Codice Stanza: <strong style="font-size:20px; color:#fff; background:#1565c0; padding:2px 8px; border-radius:4px;">${currentRoomCode}</strong><br>Connessi (${lobbyPlayers.length}/4): <strong>${lobbyPlayers.join(", ")}</strong>`;
            if (lobbyPlayers.length >= 2) {
                document.getElementById("btn-start-online").style.display = "inline-block";
            }
            sendRoomMessage({ type: "lobbyUpdate", playersList: lobbyPlayers });
        } else if (msg.type === "syncState" && msg.senderId !== myPlayerId) {
            applyGameState(msg.state);
        }
    });
}

function joinOnlineGame() {
    const name = document.getElementById("online-player-name").value.trim() || "Augusto";
    const code = document.getElementById("join-room-code").value.trim().toUpperCase();
    if (!code) { alert("Inserisci il Codice Stanza!"); return; }

    currentRoomCode = code;
    isHost = false;
    isOnline = true;
    const statusEl = document.getElementById("lobby-status");
    statusEl.innerText = "Connessione alla stanza...";

    connectToBroker(currentRoomCode, () => {
        statusEl.innerText = "Collegato! Invio richiesta ingresso...";
        sendRoomMessage({ type: "join", name: name });
    }, (msg) => {
        if (msg.type === "lobbyUpdate") {
            const idx = msg.playersList.indexOf(name);
            if (idx !== -1) myPlayerId = idx;
            statusEl.innerText = `Dentro la stanza! Giocatori: ${msg.playersList.join(", ")}. Attendi l'avvio...`;
        } else if (msg.type === "startMatch") {
            initOnlinePlayersUI(msg.state.players);
            document.getElementById("setup-modal").style.display = "none";
            applyGameState(msg.state);
        } else if (msg.type === "syncState" && msg.senderId !== myPlayerId) {
            applyGameState(msg.state);
        }
    });
}

function startOnlineMatch() {
    if (!isHost || lobbyPlayers.length < 2) return;
    const themes = [
        { colorClass: "p1", badgeColor: "#e53935" },
        { colorClass: "p2", badgeColor: "#1e88e5" },
        { colorClass: "p3", badgeColor: "#43a047" },
        { colorClass: "p4", badgeColor: "#fb8c00" }
    ];

    players = [];
    lobbyPlayers.forEach((pName, i) => {
        const theme = themes.at(i);
        players.push({
            id: i, name: pName, money: 1500, pos: 0, bankrupt: false,
            inJail: false, jailTurns: 0, hasVeto: true, hasTribuneGrace: false,
            colorClass: theme.colorClass, badgeColor: theme.badgeColor
        });
    });

    initOnlinePlayersUI(players);
    document.getElementById("setup-modal").style.display = "none";
    addLog(`Partita Online iniziata! Tocca a ${players.at(0).name}.`);

    const initialState = getFullGameState();
    sendRoomMessage({ type: "startMatch", state: initialState });
    applyGameState(initialState);
}

function initOnlinePlayersUI(playersList) {
    const container = document.getElementById("players-container");
    container.innerHTML = "";
    playersList.forEach((p, i) => {
        container.innerHTML += `
            <div id="card-p${i}" class="player-card" onclick="showProperties(${i})">
                <div style="color:${p.badgeColor}; font-weight:bold;">\u25CF ${p.name}</div>
                <div>Sesterzi: <span id="money-p${i}">${p.money}</span> HS</div>
                <div style="font-size:10px;">Pos: <span id="pos-p${i}">Arco di Trionfo</span></div>
            </div>`;
    });
}

function getFullGameState() {
    return {
        players: players,
        tiles: tiles.map(t => ({
            owner: t.owner,
            houses: t.houses || 0,
            mortgaged: t.mortgaged || false
        })),
        currentPlayer: currentPlayer,
        lastBoughtTileIndex: lastBoughtTileIndex,
        logHtml: document.getElementById("log").innerHTML,
        auctionState: typeof auctionState !== "undefined" ? auctionState : null
    };
}

function sendGameState() {
    if (!isOnline) return;
    const state = getFullGameState();
    sendRoomMessage({ type: "syncState", senderId: myPlayerId, state: state });
    enforceTurnLocks();
}

function applyGameState(state) {
    players = state.players;
    currentPlayer = state.currentPlayer;
    lastBoughtTileIndex = state.lastBoughtTileIndex;

    state.tiles.forEach((tData, i) => {
        tiles.at(i).owner = tData.owner;
        tiles.at(i).houses = tData.houses;
        tiles.at(i).mortgaged = tData.mortgaged;
    });

    const logEl = document.getElementById("log");
    if (logEl && state.logHtml) {
        logEl.innerHTML = state.logHtml;
        logEl.scrollTop = logEl.scrollHeight;
    }

    if (state.auctionState && typeof auctionState !== "undefined") {
        auctionState = state.auctionState;
        const aucModal = document.getElementById("auction-modal");
        if (aucModal) {
            aucModal.style.display = auctionState.active ? "flex" : "none";
            if (auctionState.active) updateAuctionUI();
        }
    }

    updateUI();
    enforceTurnLocks();
}

function enforceTurnLocks() {
    if (!isOnline) return;
    const isMyTurn = (currentPlayer === myPlayerId);
    const btnRoll = document.getElementById("btn-roll");
    const btnBuy = document.getElementById("btn-buy");
    const btnEnd = document.getElementById("btn-end");
    const btnTrade = document.getElementById("btn-trade");
    const btnBuild = document.getElementById("btn-build");
    const btnColosseum = document.getElementById("btn-colosseum");

    if (!isMyTurn) {
        if (btnRoll) btnRoll.disabled = true;
        if (btnBuy) btnBuy.disabled = true;
        if (btnEnd) btnEnd.disabled = true;
        if (btnTrade) btnTrade.disabled = true;
        if (btnBuild) btnBuild.disabled = true;
        if (btnColosseum) btnColosseum.disabled = true;
        return;
    }

    // È il mio turno! Controllo se ho già tirato i dadi in questo turno
    const logLines = document.getElementById("log").innerText.trim().split("\n");
    const lastLine = logLines.at(-1) || "";
    const myName = players.at(myPlayerId).name;

    if (btnTrade) btnTrade.disabled = false;

    if (lastLine.includes(`--- Tocca a ${myName} ---`)) {
        if (btnRoll) btnRoll.disabled = false;
        if (btnBuy) btnBuy.disabled = true;
        if (btnEnd) btnEnd.disabled = true;
    }
}

const originalUpdateUI = updateUI;
updateUI = function() {
    originalUpdateUI();
    enforceTurnLocks();
};
