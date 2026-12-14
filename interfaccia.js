function addLog(msg) {
    const log = document.getElementById("log");
    log.innerHTML += `> ${msg}<br>`;
    log.scrollTop = log.scrollHeight;
}

function updateUI() {
    tiles.forEach((tile, i) => {
        document.getElementById("tokens-" + i).innerHTML = "";
        document.getElementById("owner-" + i).innerHTML = "";
        document.getElementById("bld-" + i).innerHTML = "";
        if (tile.type === "prop" && typeof tile.owner === "number" && players.at(tile.owner)) {
            const owner = players.at(tile.owner);
            document.getElementById("owner-" + i).innerHTML = `<span class="owner-badge" style="background:${owner.badgeColor}">${owner.name}</span>`;
            if (tile.houses > 0) {
                document.getElementById("bld-" + i).innerText = tile.houses === 5 ? "\u{1F3DB}" : "\u{1F3E0}".repeat(tile.houses);
            }
        }
    });

    players.forEach((p, idx) => {
        const card = document.getElementById("card-p" + idx);
        if (p.bankrupt) {
            card.classList.add("bankrupt");
            card.classList.remove("active-turn");
            document.getElementById("money-p" + idx).innerText = "ELIMINATO";
            return;
        }
        document.getElementById("money-p" + idx).innerText = p.money;
        document.getElementById("pos-p" + idx).innerText = tiles.at(p.pos).name;
        document.getElementById("tokens-" + p.pos).innerHTML += `<span class="token ${p.colorClass}" style="background-color:${p.badgeColor}; border:2px solid #fff; width:14px; height:14px; display:inline-block; border-radius:50%; margin:1px; box-shadow:0 1px 3px rgba(0,0,0,0.8);"></span>`;
        if (idx === currentPlayer) card.classList.add("active-turn");
        else card.classList.remove("active-turn");
    });
}

function showProperties(playerId) {
    const p = players.at(playerId);
    const owned = tiles.filter(t => t.owner === playerId);
    const listDiv = document.getElementById("props-list");
    const isMyTurn = (playerId === currentPlayer);
    
    document.getElementById("props-title").innerText = `\u{1F3DB} Propriet\u00E0 di ${p.name}`;
    
    if (owned.length === 0) {
        listDiv.innerHTML = "<p style='text-align:center;'>Nessuna propriet&agrave; posseduta al momento.</p>";
    } else {
        listDiv.innerHTML = owned.map(t => {
            const tileIdx = tiles.indexOf(t);
            const currentRent = t.mortgaged ? 0 : getUtilityAndRoadRent(t, playerId, 7);
            const bld = t.houses === 5 ? " (Domus)" : (t.houses > 0 ? ` (${t.houses} Insulae)` : "");
            const status = t.mortgaged ? " <span style='color:#d32f2f; font-weight:bold;'>[IPOTECATA]</span>" : "";
            
            let actionBtn = "";
            if (isMyTurn && (!t.houses || t.houses === 0)) {
                const mVal = Math.floor(t.price / 2);
                const uVal = Math.floor(mVal * 1.1);
                actionBtn = t.mortgaged 
                    ? `<button onclick="toggleMortgage(${tileIdx})" style="padding:3px 6px; font-size:11px; margin-top:4px; background:#2e7d32;">Riscatta (${uVal} HS)</button>`
                    : `<button onclick="toggleMortgage(${tileIdx})" style="padding:3px 6px; font-size:11px; margin-top:4px; background:#b71c1c;">Ipoteca (+${mVal} HS)</button>`;
            }

            return `<div class="prop-item">
                <strong>${t.name}</strong>${bld}${status}<br>
                <span style="font-size:11px; color:#555;">Gruppo: ${t.color.toUpperCase()} | Affitto: ${currentRent} HS</span><br>
                ${actionBtn}
            </div>`;
        }).join("");
    }
    document.getElementById("props-modal").style.display = "flex";
}

function closePropsModal() {
    document.getElementById("props-modal").style.display = "none";
}
