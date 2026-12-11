import type { CloudProfilePayload } from './cloud-client';

/**
 * 汇总本地进度，作为好友可见的展示投影。
 *
 * 任一项接口失败时降级为最小信息，避免因为某个模块异常就整次同步失败。
 * 这里只读取本地状态，不涉及网络。
 */
export async function collectProfile(nickname: string): Promise<CloudProfilePayload> {
  try {
    const [appearance, summary, community, achievements] = await Promise.all([
      window.desktopApi.getAppearance(),
      window.desktopApi.getDailySummary(),
      window.desktopApi.getCommunity(),
      window.desktopApi.listAchievements(),
    ]);
    return {
      nickname,
      level: summary.level,
      partner: appearance.character,
      appearance: {
        scene: appearance.scene,
        equipped: appearance.equipped,
        discovered: appearance.discoveredItemIds.length,
      },
      town: {
        region: community.region,
        souvenirs: community.souvenirs.length,
        homeTheme: community.homeTheme,
      },
      achievements: {
        unlocked: achievements.filter((item) => item.claimed).length,
        total: achievements.length,
      },
    };
  } catch {
    return { nickname, level: 1, partner: null };
  }
}
