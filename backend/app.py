from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

WINNING_LINES = (
    (0, 1, 2), (3, 4, 5), (6, 7, 8),
    (0, 3, 6), (1, 4, 7), (2, 5, 8),
    (0, 4, 8), (2, 4, 6),
)

scores = {"X": 0, "O": 0}
game = {}


def new_game():
    game.update({
        "board": [None] * 9,
        "current_player": "X",
        "winner": None,
        "draw": False,
        "winning_cells": [],
    })


def game_state():
    return {
        **game,
        "scores": scores.copy(),
    }


def winning_line(board):
    for line in WINNING_LINES:
        if board[line[0]] and board[line[0]] == board[line[1]] == board[line[2]]:
            return line
    return None


new_game()


@app.get("/api/state")
def get_state():
    return jsonify(game_state())


@app.post("/api/move")
def make_move():
    data = request.get_json(silent=True)
    if not isinstance(data, dict) or type(data.get("cell")) is not int:
        return jsonify({"error": "Provide a cell number from 0 to 8."}), 400

    cell = data["cell"]
    if not 0 <= cell <= 8:
        return jsonify({"error": "Cell must be between 0 and 8."}), 400
    if game["winner"] or game["draw"]:
        return jsonify({"error": "The game is over. Restart to play again."}), 409
    if game["board"][cell] is not None:
        return jsonify({"error": "That cell is already occupied."}), 409

    player = game["current_player"]
    game["board"][cell] = player
    line = winning_line(game["board"])
    if line:
        game["winner"] = player
        game["winning_cells"] = list(line)
        scores[player] += 1
    elif all(game["board"]):
        game["draw"] = True
    else:
        game["current_player"] = "O" if player == "X" else "X"

    return jsonify(game_state())


@app.post("/api/restart")
def restart_game():
    new_game()
    return jsonify(game_state())


@app.post("/api/reset-score")
def reset_score():
    scores.update({"X": 0, "O": 0})
    new_game()
    return jsonify(game_state())


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
