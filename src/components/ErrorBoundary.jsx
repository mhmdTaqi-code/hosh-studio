import { Component } from "react";

/**
 * Keeps one broken subtree from blanking the whole page.
 *
 * React unmounts the entire tree on an uncaught render error, so without this a
 * single failed asset — a model that 404s, a decoder that is missing — takes the
 * site down. Anything wrapped here fails in place instead.
 */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error("[hosh]", this.props.label || "component", "failed:", error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback ?? null;
  }
}
