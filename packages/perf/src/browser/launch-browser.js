import { chromium } from "playwright";
import { resolve } from "node:path";

export async function launchBrowserSession(browserConfig = {}) {
  const launchOptions = {
    headless: browserConfig.headless ?? true
  };

  if (browserConfig.channel && browserConfig.channel !== "chromium") {
    launchOptions.channel = browserConfig.channel;
  }

  const contextOptions = {
    deviceScaleFactor: browserConfig.deviceScaleFactor,
    locale: browserConfig.locale,
    timezoneId: browserConfig.timezoneId,
    viewport: browserConfig.viewport,
    storageState: browserConfig.storageState
  };
  const userDataDir = resolveUserDataDir(browserConfig.userDataDir);
  const persistent = Boolean(userDataDir);
  const context = userDataDir
    ? await chromium.launchPersistentContext(userDataDir, {
        ...launchOptions,
        ...contextOptions
      })
    : await (await chromium.launch(launchOptions)).newContext(contextOptions);
  const browser = context.browser();
  const page = await context.newPage();
  const client = await context.newCDPSession(page);

  return {
    browser,
    client,
    context,
    page,
    async close() {
      if (persistent) {
        await context.close();
        return;
      }

      await browser.close();
    }
  };
}

export function resolveUserDataDir(userDataDir) {
  return userDataDir ? resolve(process.cwd(), userDataDir) : undefined;
}
