function rollDice() {
    const p = players.at(currentPlayer);
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const total = d1 + d2;
    const isDouble = (d1 === d2);

    const diceEl = document.getElementById("dice-result") || document.getElementById("dice-display") || document.getElementById("dice");
    if (diceEl) diceEl.innerText = `\u{1F3B2} Dadi: ${d1} + ${d2} = ${total}`;

    document.getElementById("btn-roll").disabled = true;
    document.getElementById("btn-end").disabled = false;
    document.getElementById("btn-bail").style.display = "none";

    if (p.inJail) {
        if (isDouble) {
            p.inJail = false;
            p.jailTurns = 0;
            addLog(`\u{1F3B2} ${p.name} fa doppio (${d1}+${d2}) ed esce dal Carcere!`);
        } else {
            p.jailTurns++;
            if (p.jailTurns >= 3) {
                p.money -= 50;
                p.inJail = false;
                p.jailTurns = 0;
                addLog(`\u{26D3} ${p.name} paga la cauzione obbligatoria di 50 HS ed esce.`);
            } else {
                addLog(`\u{26D3} ${p.name} resta in carcere (tentativo ${p.jailTurns}/3).`);
                updateUI();
                if (typeof sendGameState === "function") sendGameState();
                return;
            }
        }
    }

    if (p.pos + total >= 40) {
        p.money += 200;
        addLog(`${p.name} passa dall'Arco di Trionfo (+200 HS).`);
    }

    p.pos = (p.pos + total) % 40;
    const currentTile = tiles.at(p.pos);
    addLog(`${p.name} tira ${total} e arriva su ${currentTile.name}.`);

    handleTile(p, currentTile, total);
    updateUI();
    if (typeof sendGameState === "function") sendGameState();
}

function payBail() {
    const p = players.at(currentPlayer);
    if (p.inJail && p.hasTribuneGrace) {
        p.hasTribuneGrace = false;
        p.inJail = false;
        p.jailTurns = 0;
        document.getElementById("btn-bail").style.display = "none";
        addLog(`\u{1F4DC} ${p.name} usa la Grazia del Tribuno ed esce gratis dal carcere!`);
        updateUI();
    } else if (p.inJail && p.money >= 50) {
        p.money -= 50;
        p.inJail = false;
        p.jailTurns = 0;
        document.getElementById("btn-bail").style.display = "none";
        addLog(`\u{26D3} ${p.name} paga 50 HS di cauzione ed esce dal carcere! Ora tira i dadi.`);
        updateUI();
        if (typeof sendGameState === "function") sendGameState();
    }
}

function getUtilityAndRoadRent(tile, ownerId, diceTotal) {
    const roads = ["Via Appia", "Via Aurelia", "Via Flaminia", "Via Salaria"];
    const utilities = ["Acquedotto", "Zecca Imperiale"];

    if (roads.includes(tile.name)) {
        const ownedRoads = tiles.filter(t => roads.includes(t.name) && t.owner === ownerId).length;
        return 25 * Math.pow(2, ownedRoads - 1);
    }
    if (utilities.includes(tile.name)) {
        const ownedUtils = tiles.filter(t => utilities.includes(t.name) && t.owner === ownerId).length;
        return diceTotal * (ownedUtils === 2 ? 10 : 4);
    }
    const housesCount = tile.houses || 0;
    return tile.rent * (1 + housesCount);
}

function handleTile(p, tile, diceTotal = 7) {
    if (tile.type === "prop") {
        if (tile.owner === null && p.money >= tile.price) {
            document.getElementById("btn-buy").disabled = false;
            addLog(`Libero! Acquistabile per ${tile.price} HS.`);
        } else if (tile.owner !== null && tile.owner !== p.id) {
            const owner = players.at(tile.owner);
            const finalRent = getUtilityAndRoadRent(tile, owner.id, diceTotal);
            const actualPayment = Math.min(Math.max(p.money, 0), finalRent);
            p.money -= finalRent;
            owner.money += actualPayment;
            addLog(`${p.name} paga ${finalRent} HS di affitto a ${owner.name}.`);
            if (tile.name === "Colosseo" && p.money >= 50 && owner.money >= 50) {
                document.getElementById("btn-colosseum").style.display = "inline-block";
                addLog(`\u{2694} Puoi sfidare ${owner.name} ai Giochi del Colosseo!`);
            }
        } else if (tile.owner !== null && tile.owner !== p.id) {
            const owner = players.at(tile.owner);
            if (tile.mortgaged) {
                addLog(`${tile.name} \u{00E8} ipotecata: nessun affitto dovuto a ${owner.name}.`);
                return;
            }
            const finalRent = getUtilityAndRoadRent(tile, owner.id, diceTotal);
            const actualPayment = Math.min(Math.max(p.money, 0), finalRent);
            p.money -= finalRent;
            owner.money += actualPayment;
            addLog(`${p.name} paga ${finalRent} HS di affitto a ${owner.name}.`);
            if (tile.name === "Colosseo" && p.money >= 50 && owner.money >= 50) {
                document.getElementById("btn-colosseum").style.display = "inline-block";
                addLog(`\u{2694} Puoi sfidare ${owner.name} ai Giochi del Colosseo!`);
            }
        } else if (tile.owner === p.id) {
            checkBuildButton(p, tile);
        }
    } else if (tile.type === "tax") {
        p.money -= tile.amount;
        addLog(`${p.name} paga ${tile.amount} HS di tasse.`);
    } else if (tile.type === "card") {
        drawCard(p, tile.name, diceTotal);
    } else if (tile.type === "gotojail") {
        p.pos = 10;
        p.inJail = true;
        p.jailTurns = 0;
        addLog(`\u{26D3} ${p.name} finisce nel Carcere Mamertino!`);
    }
}

function drawCard(p, deckName, diceTotal = 7) {
    const isFate = deckName === "Fato degli Dei";
    const deck = isFate ? fateCards : edictCards;
    const card = deck.at(Math.floor(Math.random() * deck.length));

    document.getElementById("card-modal-title").innerText = (isFate ? "\u{26A1} " : "\u{1F4DC} ") + deckName;
    document.getElementById("card-modal-text").innerText = card.text;
    document.getElementById("card-modal").style.display = "flex";
    addLog(`[${deckName}] ${card.text}`);

    if (card.text.includes("Grazia del Tribuno")) {
        p.hasTribuneGrace = true;
        addLog(`\u{1F4DC} ${p.name} conserva la Grazia del Tribuno per uscire gratis dal Carcere!`);
    } else if (card.action === "money") {
        p.money += card.amount;
    } else if (card.action === "jail") {
        p.pos = 10;
        p.inJail = true;
        p.jailTurns = 0;
    } else if (card.action === "move") {
        if (card.target < p.pos && card.target !== 10) {
            p.money += 200;
            addLog(`${p.name} passa dall'Arco di Trionfo (+200 HS).`);
        }
        p.pos = card.target;
        handleTile(p, tiles.at(p.pos), diceTotal);
    } else if (card.action === "collectAll") {
        players.forEach(other => {
            if (other.id !== p.id && !other.bankrupt) {
                other.money -= card.amount;
                p.money += card.amount;
            }
        });
    } else if (card.action === "repairs") {
        let totalCost = 0;
        tiles.forEach(t => {
            if (t.owner === p.id && t.houses > 0) {
                totalCost += (t.houses === 5) ? card.domus : (t.houses * card.insula);
            }
        });
        p.money -= totalCost;
        addLog(`${p.name} paga ${totalCost} HS per le riparazioni.`);
    }
}

function closeCardModal() {
    document.getElementById("card-modal").style.display = "none";
}
