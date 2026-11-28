const ROWS = 25;
const COLS = 50;

const gridEl = document.getElementById("grid");
const algoSelect = document.getElementById("algorithm-select");
const algoDescEl = document.getElementById("algo-description");
const speedSlider = document.getElementById("speed-slider");
const speedValueEl = document.getElementById("speed-value");
const visualizeBtn = document.getElementById("visualize-btn");
const generateMazeBtn = document.getElementById("generate-maze-btn");
const clearPathBtn = document.getElementById("clear-path-btn");
const clearWallsBtn = document.getElementById("clear-walls-btn");
const helpBtn = document.getElementById("help-btn");
const visitedCountEl = document.getElementById("visited-count");
const pathLengthEl = document.getElementById("path-length");

// Modal elements
const welcomeModal = document.getElementById("welcome-modal");
const closeModalBtn = document.getElementById("close-modal-btn");
const modalXBtn = document.getElementById("modal-x-btn");

const ALGO_DESCRIPTIONS = {
    astar: "Uses distance and heuristics to find the shortest path quickly.",
    dijkstra: "Explores equally in all directions to guarantee the shortest path.",
    bfs: "Explores layer by layer and guarantees the shortest path on unweighted grids.",
    dfs: "Explores as deep as possible per branch — does not guarantee the shortest path.",
};

let grid = [];
let startPos = { row: 12, col: 8 };
let endPos = { row: 12, col: 41 };

let isMouseDown = false;
let dragMode = null; // 'wall' | 'erase' | 'start' | 'end'
let isRunning = false;

// --- Speed Slider ---
function getSpeedLabel(val) {
    if (val < 30) return "Slow";
    if (val < 65) return "Normal";
    if (val < 90) return "Fast";
    return "Turbo";
}

function getDelays() {
    const val = Number(speedSlider.value);
    return {
        visit: Math.max(1, Math.round((101 - val) * 0.42)),
        path: Math.max(4, Math.round((101 - val) * 0.75)),
        maze: Math.max(1, Math.round((101 - val) * 0.16)),
    };
}

function updateSpeedDisplay() {
    speedValueEl.textContent = getSpeedLabel(Number(speedSlider.value));
}

speedSlider.addEventListener("input", updateSpeedDisplay);

// --- Welcome Modal ---
function openModal() {
    welcomeModal.classList.remove("hidden");
}

function closeModal() {
    welcomeModal.classList.add("hidden");
}

helpBtn.addEventListener("click", openModal);
closeModalBtn.addEventListener("click", closeModal);
modalXBtn.addEventListener("click", closeModal);

welcomeModal.addEventListener("click", (e) => {
    if (e.target === welcomeModal) closeModal();
});

window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !welcomeModal.classList.contains("hidden")) {
        closeModal();
    }
});

// --- Algorithm Description ---
function updateAlgoDescription() {
    algoDescEl.textContent = ALGO_DESCRIPTIONS[algoSelect.value] || "";
}

algoSelect.addEventListener("change", updateAlgoDescription);

// --- Grid Setup ---
function createGrid() {
    gridEl.innerHTML = "";
    grid = [];

    for (let r = 0; r < ROWS; r++) {
        const rowArr = [];
        for (let c = 0; c < COLS; c++) {
            const cellEl = document.createElement("div");
            cellEl.className = "cell";
            cellEl.dataset.row = r;
            cellEl.dataset.col = c;

            const node = {
                row: r,
                col: c,
                isWall: false,
                distance: Infinity,
                fScore: Infinity,
                isVisited: false,
                previous: null,
                el: cellEl,
            };

            if (r === startPos.row && c === startPos.col) cellEl.classList.add("start");
            if (r === endPos.row && c === endPos.col) cellEl.classList.add("end");

            cellEl.addEventListener("mousedown", (e) => {
                e.preventDefault();
                handlePointerDown(r, c);
            });
            cellEl.addEventListener("mouseenter", () => handlePointerEnter(r, c));

            gridEl.appendChild(cellEl);
            rowArr.push(node);
        }
        grid.push(rowArr);
    }
}

window.addEventListener("mouseup", () => {
    isMouseDown = false;
    dragMode = null;
});

// Touch support for mobile
gridEl.addEventListener("touchstart", (e) => {
    const target = e.target.closest(".cell");
    if (!target) return;
    e.preventDefault();
    handlePointerDown(+target.dataset.row, +target.dataset.col);
}, { passive: false });

gridEl.addEventListener("touchmove", (e) => {
    if (!isMouseDown) return;
    e.preventDefault();
    const touch = e.touches[0];
    const target = document.elementFromPoint(touch.clientX, touch.clientY)?.closest(".cell");
    if (target) handlePointerEnter(+target.dataset.row, +target.dataset.col);
}, { passive: false });

window.addEventListener("touchend", () => {
    isMouseDown = false;
    dragMode = null;
});

// --- Interaction Handlers ---
function handlePointerDown(r, c) {
    if (isRunning) return;
    isMouseDown = true;

    if (r === startPos.row && c === startPos.col) {
        dragMode = "start";
    } else if (r === endPos.row && c === endPos.col) {
        dragMode = "end";
    } else {
        dragMode = grid[r][c].isWall ? "erase" : "wall";
        setWall(r, c, dragMode === "wall");
    }
}

function handlePointerEnter(r, c) {
    if (!isMouseDown || isRunning) return;

    if (dragMode === "start") {
        if (r === endPos.row && c === endPos.col) return;
        moveSpecialNode("start", r, c);
    } else if (dragMode === "end") {
        if (r === startPos.row && c === startPos.col) return;
        moveSpecialNode("end", r, c);
    } else if (dragMode === "wall" || dragMode === "erase") {
        if ((r === startPos.row && c === startPos.col) || (r === endPos.row && c === endPos.col)) {
            return;
        }
        setWall(r, c, dragMode === "wall");
    }
}

function setWall(r, c, isWall) {
    const node = grid[r][c];
    node.isWall = isWall;
    node.el.classList.remove("visited", "path");
    node.el.classList.toggle("wall", isWall);
}

function moveSpecialNode(type, newRow, newCol) {
    const oldPos = type === "start" ? startPos : endPos;
    grid[oldPos.row][oldPos.col].el.classList.remove(type);

    const targetNode = grid[newRow][newCol];
    targetNode.isWall = false;
    targetNode.el.classList.remove("wall", "visited", "path");
    targetNode.el.classList.add(type);

    if (type === "start") startPos = { row: newRow, col: newCol };
    else endPos = { row: newRow, col: newCol };
}

// --- Clear Helpers ---
function resetStats() {
    visitedCountEl.textContent = "0";
    pathLengthEl.textContent = "0";
    pathLengthEl.classList.remove("no-path");
}

function clearPath() {
    resetStats();
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const node = grid[r][c];
            node.distance = Infinity;
            node.fScore = Infinity;
            node.isVisited = false;
            node.previous = null;
            node.el.classList.remove("visited", "path");
        }
    }
}

function clearWalls() {
    clearPath();
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            grid[r][c].isWall = false;
            grid[r][c].el.classList.remove("wall");
        }
    }
}

// --- Maze Generation (Recursive Division) ---
function randomOdd(min, max) {
    const odds = [];
    for (let i = min; i <= max; i++) {
        if (i % 2 !== 0) odds.push(i);
    }
    return odds[Math.floor(Math.random() * odds.length)];
}

function randomEven(min, max) {
    const evens = [];
    for (let i = min; i <= max; i++) {
        if (i % 2 === 0) evens.push(i);
    }
    return evens[Math.floor(Math.random() * evens.length)];
}

function buildRecursiveDivisionWalls(rowStart, rowEnd, colStart, colEnd, walls) {
    const height = rowEnd - rowStart;
    const width = colEnd - colStart;
    if (height < 2 || width < 2) return;

    const horizontal =
        height > width ? true : width > height ? false : Math.random() < 0.5;

    if (horizontal) {
        const wallRow = randomEven(rowStart + 1, rowEnd - 1);
        const passageCol = randomOdd(colStart, colEnd);

        for (let c = colStart; c <= colEnd; c++) {
            if (c !== passageCol) walls.push([wallRow, c]);
        }

        buildRecursiveDivisionWalls(rowStart, wallRow - 1, colStart, colEnd, walls);
        buildRecursiveDivisionWalls(wallRow + 1, rowEnd, colStart, colEnd, walls);
    } else {
        const wallCol = randomEven(colStart + 1, colEnd - 1);
        const passageRow = randomOdd(rowStart, rowEnd);

        for (let r = rowStart; r <= rowEnd; r++) {
            if (r !== passageRow) walls.push([r, wallCol]);
        }

        buildRecursiveDivisionWalls(rowStart, rowEnd, colStart, wallCol - 1, walls);
        buildRecursiveDivisionWalls(rowStart, rowEnd, wallCol + 1, colEnd, walls);
    }
}

async function generateMaze() {
    if (isRunning) return;
    clearWalls();
    setControlsDisabled(true);

    const walls = [];

    for (let c = 0; c < COLS; c++) {
        walls.push([0, c], [ROWS - 1, c]);
    }
    for (let r = 1; r < ROWS - 1; r++) {
        walls.push([r, 0], [r, COLS - 1]);
    }

    buildRecursiveDivisionWalls(1, ROWS - 2, 1, COLS - 2, walls);

    for (const [r, c] of walls) {
        if ((r === startPos.row && c === startPos.col) || (r === endPos.row && c === endPos.col)) {
            continue;
        }
        if (!grid[r][c].isWall) {
            setWall(r, c, true);
            await sleep(getDelays().maze);
        }
    }

    setControlsDisabled(false);
}

// --- Pathfinding Algorithms ---
function getNeighbors(node) {
    const neighbors = [];
    const { row, col } = node;
    if (row > 0) neighbors.push(grid[row - 1][col]);
    if (row < ROWS - 1) neighbors.push(grid[row + 1][col]);
    if (col > 0) neighbors.push(grid[row][col - 1]);
    if (col < COLS - 1) neighbors.push(grid[row][col + 1]);
    return neighbors.filter((n) => !n.isWall);
}

function heuristic(a, b) {
    return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

function runAStar(start, end) {
    const visitedOrder = [];
    const openSet = [start];
    start.distance = 0;
    start.fScore = heuristic(start, end);

    while (openSet.length > 0) {
        openSet.sort((a, b) => a.fScore - b.fScore);
        const current = openSet.shift();

        if (current.isVisited) continue;
        current.isVisited = true;
        visitedOrder.push(current);
        if (current === end) return visitedOrder;

        for (const neighbor of getNeighbors(current)) {
            if (neighbor.isVisited) continue;
            const tentativeG = current.distance + 1;

            if (tentativeG < neighbor.distance) {
                neighbor.previous = current;
                neighbor.distance = tentativeG;
                neighbor.fScore = tentativeG + heuristic(neighbor, end);
                if (!openSet.includes(neighbor)) openSet.push(neighbor);
            }
        }
    }
    return visitedOrder;
}

function runDijkstra(start, end) {
    const visitedOrder = [];
    const unvisited = grid.flat();
    start.distance = 0;

    while (unvisited.length > 0) {
        unvisited.sort((a, b) => a.distance - b.distance);
        const closest = unvisited.shift();

        if (closest.isWall) continue;
        if (closest.distance === Infinity) return visitedOrder;

        closest.isVisited = true;
        visitedOrder.push(closest);
        if (closest === end) return visitedOrder;

        for (const neighbor of getNeighbors(closest)) {
            if (!neighbor.isVisited && closest.distance + 1 < neighbor.distance) {
                neighbor.distance = closest.distance + 1;
                neighbor.previous = closest;
            }
        }
    }
    return visitedOrder;
}

function runBFS(start, end) {
    const visitedOrder = [];
    const queue = [start];
    start.isVisited = true;

    while (queue.length > 0) {
        const current = queue.shift();
        visitedOrder.push(current);
        if (current === end) return visitedOrder;

        for (const neighbor of getNeighbors(current)) {
            if (!neighbor.isVisited) {
                neighbor.isVisited = true;
                neighbor.previous = current;
                queue.push(neighbor);
            }
        }
    }
    return visitedOrder;
}

function runDFS(start, end) {
    const visitedOrder = [];
    const stack = [start];

    while (stack.length > 0) {
        const current = stack.pop();
        if (current.isVisited) continue;

        current.isVisited = true;
        visitedOrder.push(current);
        if (current === end) return visitedOrder;

        for (const neighbor of getNeighbors(current)) {
            if (!neighbor.isVisited) {
                neighbor.previous = current;
                stack.push(neighbor);
            }
        }
    }
    return visitedOrder;
}

function getShortestPath(endNode) {
    const path = [];
    let curr = endNode;
    while (curr) {
        path.unshift(curr);
        curr = curr.previous;
    }
    return path.length > 1 ? path : [];
}

// --- Visualization ---
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function setControlsDisabled(state) {
    isRunning = state;
    visualizeBtn.disabled = state;
    generateMazeBtn.disabled = state;
    clearPathBtn.disabled = state;
    clearWallsBtn.disabled = state;
    algoSelect.disabled = state;
}

async function visualize() {
    if (isRunning) return;
    clearPath();
    setControlsDisabled(true);

    const startNode = grid[startPos.row][startPos.col];
    const endNode = grid[endPos.row][endPos.col];
    const algo = algoSelect.value;

    let visitedOrder = [];
    if (algo === "astar") visitedOrder = runAStar(startNode, endNode);
    else if (algo === "dijkstra") visitedOrder = runDijkstra(startNode, endNode);
    else if (algo === "bfs") visitedOrder = runBFS(startNode, endNode);
    else visitedOrder = runDFS(startNode, endNode);

    let visitedCount = 0;
    for (const node of visitedOrder) {
        visitedCount++;
        visitedCountEl.textContent = visitedCount;

        if (node !== startNode && node !== endNode) {
            node.el.classList.add("visited");
            await sleep(getDelays().visit);
        }
    }

    const shortestPath = getShortestPath(endNode);
    if (shortestPath.length === 0) {
        pathLengthEl.textContent = "No path found";
        pathLengthEl.classList.add("no-path");
    } else {
        let steps = 0;
        for (let i = 1; i < shortestPath.length; i++) {
            steps++;
            pathLengthEl.textContent = steps;
            const node = shortestPath[i];

            if (node !== endNode) {
                node.el.classList.remove("visited");
                node.el.classList.add("path");
                await sleep(getDelays().path);
            }
        }
    }

    setControlsDisabled(false);
}

// --- Button Events ---
visualizeBtn.addEventListener("click", visualize);
generateMazeBtn.addEventListener("click", generateMaze);
clearPathBtn.addEventListener("click", () => !isRunning && clearPath());
clearWallsBtn.addEventListener("click", () => !isRunning && clearWalls());

// Init
updateSpeedDisplay();
updateAlgoDescription();
createGrid();
openModal();