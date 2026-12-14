function toggleMortgage(tileIndex) {
    const p = players.at(currentPlayer);
    const tile = tiles.at(tileIndex);

    if (tile.owner !== p.id) return;

    if (tile.houses && tile.houses > 0) {
        alert("Devi prima demolire le costruzioni su questo terreno!");
        return;
    }

    const mortgageValue = Math.floor(tile.price / 2);
    const unmortgageCost = Math.floor(mortgageValue * 1.1);

    if (!tile.mortgaged) {
        tile.mortgaged = true;
        p.money += mortgageValue;
        addLog(`\u{1F4B0} ${p.name} ipoteca ${tile.name} e incassa ${mortgageValue} HS.`);
    } else {
        if (p.money < unmortgageCost) {
            alert(`Ti servono ${unmortgageCost} HS per riscattare ${tile.name}!`);
            return;
        }
        tile.mortgaged = false;
        p.money -= unmortgageCost;
        addLog(`\u{1F3DB} ${p.name} riscatta ${tile.name} pagando ${unmortgageCost} HS.`);
    }

    showProperties(p.id);
    updateUI();
    if (typeof sendGameState === "function") sendGameState();
}
