import { IActionHandler } from '../../domain/contracts/IActionHandler.js';

export class ListAllTabsActionHandler extends IActionHandler {
  constructor(profileRegistry, transport) {
    super();
    this.profileRegistry = profileRegistry;
    this.transport = transport;
  }

  canHandle(actionName) {
    return actionName === 'list_all_tabs' || actionName === 'attach_tab';
  }

  async handle(envelope, context = {}) {
    const { targetClientId, targetProfileId } = context;
    const message = {
      id: envelope.id,
      action: envelope.action,
      params: envelope.params
    };
    const result = await this.transport.send(targetClientId, message, envelope.timeout);

    if (targetProfileId && result) {
      if (Array.isArray(result.tabs)) {
        for (const tab of result.tabs) {
          const tid = tab?.id ?? tab?.tabId;
          if (tid) {
            this.profileRegistry.mapTabToProfile(tid, targetProfileId);
          }
        }
      }
      const singleTabId = result.tabId ?? envelope.params?.tabId;
      if (envelope.action === 'attach_tab' && singleTabId) {
        this.profileRegistry.mapTabToProfile(singleTabId, targetProfileId);
      }
    }

    return result;
  }
}
