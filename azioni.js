function buyProperty() {
    const p = players.at(currentPlayer);
    const tile = tiles.at(p.pos);
    if (tile.owner === null && p.money >= tile.price) {
        p.money -= tile.price;
        tile.owner = p.id;
        tile.houses = 0;
        lastBoughtTileIndex = p.pos;
        document.getElementById("btn-buy").disabled = true;

        const hasOpponentWithVeto = players.some(other => other.id !== p.id && !other.bankrupt && other.hasVeto && other.money >= 50);
        if (hasOpponentWithVeto) {
            document.getElementById("btn-veto").style.display = "inline-block";
            addLog(`\u{1F4DC} Un avversario pu\u{00F2} usare il Veto del Senato per annullare l'acquisto!`);
        }
        addLog(`\u{1F3DB} ${p.name} acquista ${tile.name} per ${tile.price} HS!`);
        checkBuildButton(p, tile);
        updateUI();
        if (typeof sendGameState === "function") sendGameState();
    }
}

function hasMonopoly(playerId, color) {
    if (!color || color === "special") return false;
    const group = tiles.filter(t => t.color === color);
    return group.every(t => t.owner === playerId);
}

function checkBuildButton(p, tile) {
    const btnBuild = document.getElementById("btn-build");
    if (tile.owner === p.id && hasMonopoly(p.id, tile.color) && tile.houses < 5 && p.money >= tile.buildCost) {
        btnBuild.style.display = "inline-block";
        btnBuild.innerText = tile.houses === 4 ? `\u{1F3D7} Costruisci Domus (${tile.buildCost} HS)` : `\u{1F3D7} Costruisci Insula (${tile.buildCost} HS)`;
    } else {
        btnBuild.style.display = "none";
    }
}

function buildStructure() {
    const p = players.at(currentPlayer);
    const tile = tiles.at(p.pos);
    if (tile.owner === p.id && hasMonopoly(p.id, tile.color) && tile.houses < 5 && p.money >= tile.buildCost) {
        p.money -= tile.buildCost;
        tile.houses++;
        const tipo = tile.houses === 5 ? "una DOMUS PATRIZIA" : `un'INSULA (${tile.houses}/4)`;
        addLog(`\u{1F3D7} ${p.name} costruisce ${tipo} su ${tile.name} (-${tile.buildCost} HS)!`);
        checkBuildButton(p, tile);
        updateUI();
        if (typeof sendGameState === "function") sendGameState();
    }
}

function endTurn() {
    const p = players.at(currentPlayer);
    const currentTile = tiles.at(p.pos);

    if (!p.bankrupt && currentTile.type === "prop" && currentTile.owner === null) {
        startAuction(p.pos);
        return;
    }
    finishEndTurn();
}

function finishEndTurn() {
    const p = players.at(currentPlayer);

    if (p.money < 0) {
        p.bankrupt = true;
        addLog(`\u{1F480} ${p.name} \u{00E8} in bancarotta ed \u{00E8} stato eliminato!`);
        tiles.forEach(t => { if (t.owner === p.id) { t.owner = null; t.houses = 0; t.mortgaged = false; } });
    }

    const activePlayers = players.filter(pl => !pl.bankrupt);
    if (activePlayers.length === 1) {
        addLog(`\u{1F3C6} VITTORIA! ${activePlayers.at(0).name} conquista l'Impero Romano!`);
        document.getElementById("btn-roll").disabled = true;
        document.getElementById("btn-end").disabled = true;
        updateUI();
        if (typeof sendGameState === "function") sendGameState();
        return;
    }

    do {
        currentPlayer = (currentPlayer + 1) % players.length;
    } while (players.at(currentPlayer).bankrupt);

    const nextP = players.at(currentPlayer);
    lastBoughtTileIndex = null;
    document.getElementById("btn-roll").disabled = false;
    document.getElementById("btn-buy").disabled = true;
    document.getElementById("btn-end").disabled = true;
    document.getElementById("btn-build").style.display = "none";
    document.getElementById("btn-colosseum").style.display = "none";
    document.getElementById("btn-veto").style.display = "none";

    const btnBail = document.getElementById("btn-bail");
    if (nextP.inJail && (nextP.money >= 50 || nextP.hasTribuneGrace)) {
        btnBail.style.display = "inline-block";
        btnBail.innerText = nextP.hasTribuneGrace ? "\u{1F4DC} Usa Grazia del Tribuno" : "\u{26D3} Paga Cauzione (50 HS)";
    } else {
        btnBail.style.display = "none";
    }

    addLog(`--- Tocca a ${nextP.name} ---`);
    updateUI();
    if (typeof sendGameState === "function") sendGameState();
}

function colosseumDuel() {
    const challenger = players.at(currentPlayer);
    const tile = tiles.at(challenger.pos);
    const defender = players.at(tile.owner);
    const cRoll = Math.floor(Math.random() * 6) + 1;
    const dRoll = Math.floor(Math.random() * 6) + 1;

    document.getElementById("btn-colosseum").style.display = "none";
    addLog(`\u{2694} SFIDA AL COLOSSEO! ${challenger.name} tira ${cRoll} vs ${defender.name} che tira ${dRoll}.`);

    if (cRoll > dRoll) {
        challenger.money += 50;
        defender.money -= 50;
        addLog(`\u{1F3C6} ${challenger.name} vince i Giochi e incassa 50 HS da ${defender.name}!`);
    } else if (dRoll > cRoll) {
        defender.money += 50;
        challenger.money -= 50;
        addLog(`\u{1F6E1} ${defender.name} difende l'arena e vince 50 HS da ${challenger.name}!`);
    } else {
        addLog(`\u{1F91D} Pareggio nell'arena! Nessuno perde Sesterzi.`);
    }
    updateUI();
    if (typeof sendGameState === "function") sendGameState();
}

function useSenateVeto() {
    if (lastBoughtTileIndex === null) return;
    const buyer = players.at(currentPlayer);
    const tile = tiles.at(lastBoughtTileIndex);
    const vetoer = players.find(other => other.id !== buyer.id && !other.bankrupt && other.hasVeto && other.money >= 50);

    if (vetoer) {
        vetoer.money -= 50;
        vetoer.hasVeto = false;
        buyer.money += tile.price;
        tile.owner = null;
        tile.houses = 0;
        lastBoughtTileIndex = null;
        document.getElementById("btn-veto").style.display = "none";
        document.getElementById("btn-build").style.display = "none";
        addLog(`\u{1F4DC} VETO DEL SENATO! ${vetoer.name} paga 50 HS e annulla l'acquisto di ${tile.name}!`);
        updateUI();
        if (typeof sendGameState === "function") sendGameState();
    }
}
