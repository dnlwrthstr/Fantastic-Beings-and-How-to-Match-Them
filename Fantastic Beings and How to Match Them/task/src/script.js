const BEINGS = ['zouwu', 'swooping', 'salamander', 'puffskein', 'kelpie'];

// Sound
let CLICK_SOUND_PATH = '../../sounds/click.wav';
let MATCH_SOUND_PATH = '../../sounds/match.wav';
let clickAudio;
let matchAudio;
function playClickSound() {
    try {
        if (!clickAudio) {
            clickAudio = new Audio(CLICK_SOUND_PATH);
        }
        // rewind to start to allow rapid consecutive plays
        clickAudio.currentTime = 0;
        const p = clickAudio.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) {
        // ignore audio errors (e.g., in test environments)
    }
}
function playMatchSound() {
    try {
        if (!matchAudio) {
            matchAudio = new Audio(MATCH_SOUND_PATH);
        }
        matchAudio.currentTime = 0;
        const p = matchAudio.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) {
        // ignore audio errors (e.g., in test environments)
    }
}

// Game state for this stage
let GAME_MOVES_LEFT = 1;
let GAME_SCORE = 0;
let GAME_REQUIRED = { zouwu: 3, kelpie: 0 };
let GAME_OVER = false;

function updateStatusUI() {
    const mv = document.getElementById('moves-value');
    const sc = document.getElementById('score-value');
    const z = document.querySelector('#beings-for-win span.zouwu');
    const k = document.querySelector('#beings-for-win span.kelpie');
    if (mv) mv.innerText = String(GAME_MOVES_LEFT);
    if (sc) sc.innerText = String(GAME_SCORE);
    if (z) z.innerText = String(Math.max(0, GAME_REQUIRED.zouwu));
    if (k) k.innerText = String(Math.max(0, GAME_REQUIRED.kelpie));
}

function setFooterMessage(msg) {
    const el = document.getElementById('game-footer');
    if (el) el.innerText = msg;
}

function endGame(won) {
    GAME_OVER = true;
    // Ensure no more moves
    GAME_MOVES_LEFT = 0;
    updateStatusUI();
    if (won) {
        setFooterMessage('You won! Reload the page to start the game again.');
    } else {
        setFooterMessage('You lost! Reload the page to start the game again.');
    }
}

function afterMoveCheckWinLose() {
    // Victory when all required counts are zero or below
    const won = (GAME_REQUIRED.zouwu <= 0) && (GAME_REQUIRED.kelpie <= 0);
    if (won) {
        endGame(true);
        return;
    }
    // Loss when no moves left and not won
    if (GAME_MOVES_LEFT <= 0) {
        endGame(false);
    }
}


// Count rewards ONLY if a required being was part of the swap
function applyMatchRewards(seqSet, swappedBeings) {
    if (!seqSet || seqSet.size === 0) return;

    // Which required beings are still needed?
    const requiredKeys = Object.keys(GAME_REQUIRED).filter(k => GAME_REQUIRED[k] > 0);

    // Did the swap involve any still-required being?
    const impactedKey = requiredKeys.find(k => swappedBeings.includes(k));

    if (impactedKey) {
        // Decrement that requirement by the number of cleared cells (clamp to 0)
        GAME_REQUIRED[impactedKey] = Math.max(0, GAME_REQUIRED[impactedKey] - seqSet.size);
        // Score: +10 per cleared cell
        GAME_SCORE += seqSet.size * 10;
    }
    // else: match happened but none of the swapped pieces were required → don’t reduce requirements

    updateStatusUI();
}

// Initialize UI on load of script
updateStatusUI();

window.generateRandomBeingName = function (excludedBeings = []) {
    const pool = BEINGS.filter(b => !excludedBeings.includes(b));
    const src = pool.length ? pool : BEINGS; // fallback if all excluded
    return src[Math.floor(Math.random() * src.length)];
};

window.renderMap = function (rowsCount, colsCount) {
    const map = document.getElementById("map");
    for (let ri = 0; ri < rowsCount; ri++) {
        let row = map.insertRow();
        row.classList.add("row");
        for (let ci = 0; ci < colsCount; ci++) {
            let cell = row.insertCell(ci);
            cell.classList.add('cell');
        }
    }
}

window.clearMap = function () {
    document.getElementById("map").innerHTML = '';
}

window.redrawMap = function (array) {
    window.gridArray = array;
    const prev = document.querySelector('#map .cell.selected');
    if (prev) prev.classList.remove('selected');

    const map = document.getElementById("map");
    const rows = map?.rows;
    if (!Array.isArray(array) || !rows || rows.length !== array.length) return false;
    for (let ri = 0; ri < array.length; ri++) {
        if (rows[ri].cells.length !== array[ri].length) return false;
    }

    for (let ri = 0; ri < array.length; ri++) {
        const cells = rows[ri].cells;
        for (let ci = 0; ci < cells.length; ci++) {
            const cell = cells[ci];
            const being = array[ri][ci] || '';

            cell.replaceChildren();
            cell.dataset.being = being;

            if (being) {
                const coords = `x${ci}_y${ri}`;
                cell.classList.add(coords);

                const img = document.createElement('img');
                img.src = `../../img/beings/${being}.png`;
                img.alt = being;
                img.dataset.coords = coords;
                cell.appendChild(img);
            }
        }
    }
    return true;
}

function clearCell(cell) {
    const r = cell.parentElement.rowIndex;
    const c = cell.cellIndex;

    // trigger disappearance animation overlay
    cell.classList.add('disappearing');
    // ensure the class is removed after animation completes (800ms)
    setTimeout(() => cell.classList.remove('disappearing'), 800);

    // clear content immediately (logic stays the same)
    cell.dataset.being = '';
    if (cell.firstElementChild) cell.firstElementChild.remove();

    // update the backing grid
    window.gridArray[r][c] = '';
}

function populateCell() {
    const cells = document.getElementsByClassName('cell');
    for (let cell of cells) {
        if (cell.dataset.being) continue;

        const r = cell.parentElement.rowIndex;
        const c = cell.cellIndex;

        const excludes = [];
        // Avoid forming a triple with two to the left
        if (c >= 2 && window.gridArray[r][c - 1] === window.gridArray[r][c - 2] && window.gridArray[r][c - 1] !== '') {
            excludes.push(window.gridArray[r][c - 1]);
        }
        // Avoid forming a triple with two above
        if (r >= 2 && window.gridArray[r - 1][c] === window.gridArray[r - 2][c] && window.gridArray[r - 1][c] !== '') {
            excludes.push(window.gridArray[r - 1][c]);
        }
        // NEW: Avoid forming a triple with two to the right (refill case)
        if (c + 2 < window.gridArray[r].length && window.gridArray[r][c + 1] === window.gridArray[r][c + 2] && window.gridArray[r][c + 1] !== '') {
            excludes.push(window.gridArray[r][c + 1]);
        }
        // NEW: Avoid forming a triple with two below (refill case)
        if (r + 2 < window.gridArray.length && window.gridArray[r + 1][c] === window.gridArray[r + 2][c] && window.gridArray[r + 1][c] !== '') {
            excludes.push(window.gridArray[r + 1][c]);
        }

        const being = window.generateRandomBeingName(excludes);

        // update grid first
        window.gridArray[r][c] = being;

        // update DOM
        cell.dataset.being = being;

        // remove any old x*_y* class
        for (const cls of Array.from(cell.classList)) {
            if (/^x\d+_y\d+$/.test(cls)) cell.classList.remove(cls);
        }
        const coords = `x${c}_y${r}`;
        cell.classList.add(coords);

        const img = document.createElement('img');
        img.src = `../../img/beings/${being}.png`;
        img.alt = being;
        img.dataset.coords = coords;
        cell.appendChild(img);
    }
}

function sequence(cell, seq) {
    let top = cell.cellIndex;
    let row = cell.parentElement;

    let cells = row.cells;
    while (top > 0 && cells[top - 1].dataset.being === cell.dataset.being) {
        top--;
    }
    let end = cell.cellIndex;
    while (end + 1 < cells.length && cells[end + 1].dataset.being === cell.dataset.being) {
        end++;
    }
    if (end - top >= 2) {
        if (!seq) seq = new Set();
        do {
            seq.add(cells[top++]);
        } while (top <= end);
    }

    let rows = row.parentElement.rows;
    top = row.rowIndex;
    while (top > 0 && rows[top - 1].cells[cell.cellIndex].dataset.being === cell.dataset.being) {
        top--;
    }
    end = row.rowIndex;
    while (end + 1 < rows.length && rows[end + 1].cells[cell.cellIndex].dataset.being === cell.dataset.being) {
        end++;
    }
    if (end - top >= 2) {
        if (!seq) seq = new Set();
        do {
            seq.add(rows[top++].cells[cell.cellIndex]);
        } while (top <= end);
    }
    return seq;
}

function swapCells(one, two) {
    const r1 = one.parentElement.rowIndex, c1 = one.cellIndex;
    const r2 = two.parentElement.rowIndex, c2 = two.cellIndex;

    // swap datasets
    [one.dataset.being, two.dataset.being] = [two.dataset.being, one.dataset.being];

    // swap images robustly
    const i1 = one.firstElementChild, i2 = two.firstElementChild;
    if (i1 && i2) {
        [i1.src, i2.src] = [i2.src, i1.src];
        [i1.alt, i2.alt] = [i2.alt, i1.alt];
        [i1.dataset.coords, i2.dataset.coords] = [i2.dataset.coords, i1.dataset.coords];
    } else if (i1 && !i2) {
        two.appendChild(i1);
    } else if (!i1 && i2) {
        one.appendChild(i2);
    }

    // swap the backing grid
    [window.gridArray[r1][c1], window.gridArray[r2][c2]] =
        [window.gridArray[r2][c2], window.gridArray[r1][c1]];
}

function onMapClick(event) {
    if (GAME_OVER) return;

    let cell = event.target;
    if (cell && cell.tagName === 'IMG') cell = cell.parentElement;
    if (!(cell && cell.classList.contains('cell'))) return;

    let prev = document.querySelector('#map .cell.selected');
    if (!prev) {
        cell.classList.add('selected');
        // Play click sound on selecting a creature
        playClickSound();
    } else if (prev === cell) {
        cell.classList.remove('selected');
    } else if (
        (prev.cellIndex === cell.cellIndex && 1 === Math.abs(prev.parentElement.rowIndex - cell.parentElement.rowIndex)) ||
        (prev.parentElement === cell.parentElement && 1 === Math.abs(prev.cellIndex - cell.cellIndex))
    ) {
        prev.classList.remove('selected');

        // 👇 capture beings BEFORE swap
        const beforeA = prev.dataset.being;
        const beforeB = cell.dataset.being;

        // perform swap attempt
        swapCells(cell, prev);

        let seq = sequence(cell, sequence(prev, null));
        if (seq && seq.size > 0) {
            // 👇 pass the pre-swap beings; only count if a required being was involved
            applyMatchRewards(seq, [beforeA, beforeB]);

            // Play match sound when creatures disappear
            playMatchSound();

            // Clear matches
            seq.forEach(clearCell);
        } else {
            // Revert swap if no matches
            swapCells(prev, cell);
        }

        // One move consumed per swap attempt
        if (GAME_MOVES_LEFT > 0) GAME_MOVES_LEFT--;
        updateStatusUI();

        // Check for win/lose after the move resolution
        afterMoveCheckWinLose();
    }

    if (!GAME_OVER) populateCell();
}

window.addEventListener('load', function () {
        const rowsCount = 5;
        const colsCount = 5;
        //const being = ['zouwu', 'swooping', 'salamander', 'puffskein', 'kelpie'];
        window.renderMap(rowsCount, colsCount);

        const array = [];
        for (let ri = 0; ri < rowsCount; ri++) {
            array[ri] = [];
            for (let ci = 0; ci < colsCount; ci++) {
                const excludes = [];

                // horizontal: if the two to the left are the same, exclude that being
                if (ci >= 2 && array[ri][ci - 1] === array[ri][ci - 2]) {
                    excludes.push(array[ri][ci - 1]);
                }

                // vertical: if the two above are the same, exclude that being
                if (ri >= 2 && array[ri - 1][ci] === array[ri - 2][ci]) {
                    excludes.push(array[ri - 1][ci]);
                }

                array[ri][ci] = window.generateRandomBeingName(excludes);
            }
        }
        window.redrawMap(array);

        document.getElementById('map').addEventListener('click', onMapClick);
    }
);