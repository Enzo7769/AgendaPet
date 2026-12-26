import { render } from "solid-js/web";
import "@fontsource-variable/gabarito";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/controls.css";
import "./styles/layout.css";
import "./styles/pages.css";
import "./styles/print.css";
import { App } from "./App.jsx";

render(() => <App />, document.getElementById("root"));
