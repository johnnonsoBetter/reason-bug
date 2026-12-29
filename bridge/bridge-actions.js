// Actions this site shares with other agent sites, loaded by bridge/action-bridge.html.
//
// This site shares none on purpose: the cross-site behavior is a text handoff. A peer
// site's agent runs this network with no website_* tools, and the front agent's
// {peer_rules} give it a text-only description of what this site offers and a handoff to
// this page. No capture, chat, key or page state is ever shared with a caller.
export class BridgeActions {
  static registerActions() {
    // Intentionally empty: text handoff only.
  }
}

export const registerActions = BridgeActions.registerActions;
