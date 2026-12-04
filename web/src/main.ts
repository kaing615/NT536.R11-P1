import "./styles/main.css";
import "./styles/comic.css";
import "./styles/hud.css";
import "./styles/puzzles.css";
import "./styles/experience.css";
import "./styles/themes.css";
import "./styles/motion.css";
import { mountApp } from "./ui/app";

const root = document.getElementById("game-root");
if (!root) throw new Error("#game-root missing");
mountApp(root);
