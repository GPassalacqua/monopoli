let auctionState = {
    active: false,
    tileIndex: null,
    currentBid: 0,
    highestBidderId: null,
    activeBidders: [],
    turnIdx: 0
};

function startAuction(tileIndex) {
    const tile = tiles.at(tileIndex);
    const eligiblePlayers = players.filter(p => !p.bankrupt && p.money >= 10).map(p => p.id);

    if (eligiblePlayers.length === 0) {
        addLog(`\u{1F528} Nessun giocatore ha abbastanza Sesterzi per l'asta di ${tile.name}.`);
        finishEndTurn();
        return;
    }

    auctionState = {
        active: true,
        tileIndex: tileIndex,
        currentBid: 0,
        highestBidderId: null,
        activeBidders: eligiblePlayers,
        turnIdx: 0
    };

    document.getElementById("auction-tile-info").innerText = `${tile.name} (Valore: ${tile.price} HS)`;
    document.getElementById("auction-modal").style.display = "flex";
    addLog(`\u{1F528} ASTA PUBBLICA per ${tile.name}!`);
    updateAuctionUI();
    if (typeof sendGameState === "function") sendGameState();
}

function updateAuctionUI() {
    const bidderId = auctionState.activeBidders.at(auctionState.turnIdx);
    const bidder = players.at(bidderId);
    const isMyAuctionTurn = !isOnline || (bidderId === myPlayerId);

    document.getElementById("auction-current-bid").innerText = `${auctionState.currentBid} HS`;
    document.getElementById("auction-leader").innerText = auctionState.highestBidderId !== null 
        ? players.at(auctionState.highestBidderId).name 
        : "Nessuno";

    const btn10 = document.getElementById("btn-bid-10");
    const btn50 = document.getElementById("btn-bid-50");
    const btnPass = document.querySelector("#auction-modal button[onclick='passAuction()']");

    if (isMyAuctionTurn) {
        document.getElementById("auction-turn-label").innerText = `Tocca a TE (${bidder.name} - ${bidder.money} HS)`;
        btn10.disabled = (bidder.money < (auctionState.currentBid === 0 ? 10 : auctionState.currentBid + 10));
        btn50.disabled = (bidder.money < (auctionState.currentBid === 0 ? 50 : auctionState.currentBid + 50));
        if (btnPass) btnPass.disabled = false;
    } else {
        document.getElementById("auction-turn-label").innerText = `In attesa della decisione di ${bidder.name}...`;
        btn10.disabled = true;
        btn50.disabled = true;
        if (btnPass) btnPass.disabled = true;
    }
}

function placeBid(increment) {
    const bidderId = auctionState.activeBidders.at(auctionState.turnIdx);
    const bidder = players.at(bidderId);
    const newBid = auctionState.currentBid === 0 ? increment : auctionState.currentBid + increment;

    if (bidder.money < newBid) return;

    auctionState.currentBid = newBid;
    auctionState.highestBidderId = bidderId;

    if (auctionState.activeBidders.length === 1) {
        closeAuction();
        return;
    }

    auctionState.turnIdx = (auctionState.turnIdx + 1) % auctionState.activeBidders.length;
    updateAuctionUI();
    if (typeof sendGameState === "function") sendGameState();
}

function passAuction() {
    auctionState.activeBidders.splice(auctionState.turnIdx, 1);

    if (auctionState.activeBidders.length === 0) {
        closeAuction();
        return;
    }

    if (auctionState.activeBidders.length === 1 && auctionState.highestBidderId !== null) {
        closeAuction();
        return;
    }

    if (auctionState.turnIdx >= auctionState.activeBidders.length) {
        auctionState.turnIdx = 0;
    }
    updateAuctionUI();
    if (typeof sendGameState === "function") sendGameState();
}

function closeAuction() {
    const tile = tiles.at(auctionState.tileIndex);
    document.getElementById("auction-modal").style.display = "none";
    auctionState.active = false;

    if (auctionState.highestBidderId !== null) {
        const winner = players.at(auctionState.highestBidderId);
        winner.money -= auctionState.currentBid;
        tile.owner = winner.id;
        tile.houses = 0;
        addLog(`\u{1F3C6} ${winner.name} si aggiudica ${tile.name} all'asta per ${auctionState.currentBid} HS!`);
    } else {
        addLog(`\u{1F528} L'asta per ${tile.name} va deserta.`);
    }

    updateUI();
    if (typeof sendGameState === "function") sendGameState();
    finishEndTurn();
}
