const API_URL = 'http://127.0.0.1:5000/api';
const cells = Array.from(document.querySelectorAll('.cell'));
const statusText = document.getElementById('status');
const statusRow = document.querySelector('.status-row');
const restartButton = document.getElementById('restart');
const resetScoreButton = document.getElementById('reset-score');
let requestPending = false;

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'The request could not be completed.');
  return result;
}

function render(state) {
  cells.forEach((cell, index) => {
    const mark = state.board[index];
    cell.textContent = mark || '';
    cell.disabled = requestPending || Boolean(mark) || Boolean(state.winner) || state.draw;
    cell.classList.toggle('mark-x', mark === 'X');
    cell.classList.toggle('mark-o', mark === 'O');
    cell.classList.toggle('winning', state.winning_cells.includes(index));
    cell.setAttribute('aria-label', mark ? `Cell ${index + 1}: ${mark}` : `Empty cell ${index + 1}`);
  });

  document.getElementById('score-x').textContent = state.scores.X;
  document.getElementById('score-o').textContent = state.scores.O;
  document.getElementById('score-card-x').classList.toggle('active', !state.winner && !state.draw && state.current_player === 'X');
  document.getElementById('score-card-o').classList.toggle('active', !state.winner && !state.draw && state.current_player === 'O');

  if (state.winner) {
    statusText.textContent = `Player ${state.winner} wins!`;
    statusRow.classList.add('finished');
  } else if (state.draw) {
    statusText.textContent = 'Draw! It’s a tie.';
    statusRow.classList.add('finished');
  } else {
    statusText.textContent = `Player ${state.current_player}’s turn`;
    statusRow.classList.remove('finished');
  }
}

function setPending(pending) {
  requestPending = pending;
  restartButton.disabled = pending;
  resetScoreButton.disabled = pending;
}

function showError(error) {
  statusText.textContent = error.message;
  statusRow.classList.add('finished');
}

async function play(index) {
  if (requestPending) return;
  setPending(true);
  let state;
  try {
    state = await request('/move', {
      method: 'POST',
      body: JSON.stringify({ cell: index })
    });
  } catch (error) {
    showError(error);
  } finally {
    setPending(false);
    if (state) render(state);
  }
}

async function reset(path) {
  if (requestPending) return;
  setPending(true);
  let state;
  try {
    state = await request(path, { method: 'POST' });
  } catch (error) {
    showError(error);
  } finally {
    setPending(false);
    if (state) render(state);
  }
}

cells.forEach((cell) => cell.addEventListener('click', () => play(Number(cell.dataset.cell))));
restartButton.addEventListener('click', () => reset('/restart'));
resetScoreButton.addEventListener('click', () => reset('/reset-score'));

request('/state')
  .then(render)
  .catch(() => {
    statusText.textContent = 'Could not connect. Start the Flask backend and refresh.';
    statusRow.classList.add('finished');
  });
