import App from "./App.js";
import { Models } from "./modules/index.js";

const app = new App();

app.init(Models.nakuru_optimized).catch((error) => {
    console.error("Failed to initialize the app:", error);
});
