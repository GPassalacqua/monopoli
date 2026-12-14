let players = [];
let currentPlayer = 0;
let lastBoughtTileIndex = null;

function updateNameInputs() {
    const count = parseInt(document.getElementById("num-players").value);
    const container = document.getElementById("player-inputs");
    container.innerHTML = "";
    for (let i = 0; i < count; i++) {
        container.innerHTML += `<input type="text" id="name-input-${i}" value="${playerThemes.at(i).defaultName}">`;
    }
}

function startGame() {
    const count = parseInt(document.getElementById("num-players").value);
    const playersContainer = document.getElementById("players-container");
    playersContainer.innerHTML = "";
    players = [];

    for (let i = 0; i < count; i++) {
        const theme = playerThemes.at(i);
        const inputName = document.getElementById(`name-input-${i}`).value.trim() || theme.defaultName;
        players.push({
            id: i, name: inputName, money: 1500, pos: 0, bankrupt: false,
            inJail: false, jailTurns: 0, hasVeto: true, hasTribuneGrace: false,
            colorClass: theme.colorClass, badgeColor: theme.badgeColor
        });
        playersContainer.innerHTML += `
            <div id="card-p${i}" class="player-card" onclick="showProperties(${i})" title="Clicca per vedere le propriet&#224;">
                <div style="color:${theme.badgeColor}; font-weight:bold;">\u25CF ${inputName}</div>
                <div>Sesterzi: <span id="money-p${i}">1500</span> HS</div>
                <div style="font-size:10px;">Pos: <span id="pos-p${i}">Arco di Trionfo</span></div>
            </div>`;
    }
    document.getElementById("setup-modal").style.display = "none";
    addLog(`La partita inizia! Tocca a ${players.at(0).name}.`);
    updateUI();
}

function initBoard() {
    const board = document.getElementById("board");
    tiles.forEach((tile, index) => {
        const cell = document.createElement("div");
        cell.className = "cell";
        let row, col;
        if (index <= 10) { row = 11; col = 11 - index; }
        else if (index <= 20) { row = 11 - (index - 10); col = 1; }
        else if (index <= 30) { row = 1; col = 1 + (index - 20); }
        else { row = 1 + (index - 30); col = 11; }
        cell.style.gridRow = row;
        cell.style.gridColumn = col;

        let html = `<div class="color-bar ${tile.color}"></div><div>${tile.name}</div>`;
        if (tile.price) html += `<div>${tile.price} HS</div>`;
        html += `<div class="buildings" id="bld-${index}"></div>`;
        html += `<div id="owner-${index}"></div><div class="tokens" id="tokens-${index}"></div>`;
        cell.innerHTML = html;
        board.appendChild(cell);
    });
    updateNameInputs();
}

initBoard();
