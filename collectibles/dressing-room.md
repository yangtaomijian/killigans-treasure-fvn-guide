# Dressing Room：服装、表情与解锁

在 Public v0.58c 的 **Dressing Room** 里，选好角色后就能分别调整表情（Expressions）和服装（Outfit）。衣物的取得方式、属性和穿戴条件见[装备页（Equipment）](equipment.md)，菜单和存档迁移问题见[帮助](../help.md#help-item-status)。

## Dressing Room 定位器 {#dressing-room-locator}

这里的编号和游戏里圆圈中的数字一致，包括 `3_r`、`3_h` 这样的写法。编号不连续并不代表漏了衣服。

**一个编号不一定对应一套外观。** 取得特制参赛服（Prime Attire）会开放 `3_r`，赛后剧情会开放 `3_h`，但本版选中这两项都不会显示对应衣物，无须另找两套服装。

**某个部位只有一个选项时，游戏不会显示切换图标。** 定位器用英文部位名和中文说明来对应图标，列出了本版正常游玩可以开放的服装选项。游戏里能看到哪些，还取决于已经到过的地区和成人内容设置，表情的开放条件另见 [Expressions 说明](#dressing-room-expressions)。

{{< include ../_includes/dressing-room-zh.md >}}

<a id="dressing-room-interface"></a>

## Dressing Room 的结构 {#先选人物再分别调表情与服装}

进入 **Gallery → Dressing Room**，用左右箭头切换地区或团体，再点选人物。起初可选 **Treasure Crew、Redroot、Redroot Wilds、Aris、Arcane Academy、Athlima Summit、Aris (contd.)**，从 **???** 返回水晶平原后，还会开放 **Crystal Plains** 和 **???**。到盾落谷第一天结束时，Zhokhar 也会加入 Treasure Crew。

- **Expressions 在左侧：**展开列表选择表情，不会改变右侧的服装。
- **Outfit 在右侧：**点图标选部位，再用上下箭头循环切换该部位的外观。不同部位可以自由搭配。
- **部位因人物而异：**主角可调上身、腰带、鞋靴、地图挂带、下装和内衣，解锁后还可以切换武器。部分人物另有配饰、颜色或专属外观可选，其中成人选项是否显示还取决于内容设置。

<a id="dressing-room-expressions"></a>

## Expressions {#expressions看过与可选不是一份总数}

**在剧情中见过的表情，通常就能在这里选。** 有些人物一开始就有可选表情，之后各自的列表会随本机观看记录变化，主角也一样。表情不要求持有指定装备、收齐服装或确认伴侣关系。

想补某个表情，读回对应场景前的普通存档，等人物露出那个表情后再回 Dressing Room 查看。同一画面的不同变化和服装搭配都不另算收集项。

<a id="dressing-room-unlocks"></a>

## Outfit：默认、自动与可选解锁 {#outfit默认自动与可选解锁}

**已经解锁的外观跨存档保留，能穿的衣物则要在当前存档里取得。** 默认外观随人物开放，剧情外观到相应章节自动加入。可选衣物有些要在分支中领取，有些可以进店购买，错过后能否补收见下表。

::: {.kt-adaptive-records}

{{< include ../_includes/dressing-room-summary-zh.md >}}

:::

<a id="dressing-room-state"></a>

## Equipment、穿着与外观解锁 {#equipment-持有穿着与换装解锁分别查}

::: {.kt-adaptive-records}

| 状态 | 对应记录 |
|---|---|
| 物品持有 | 在 **Equipment** 里按类别找当前存档的物品，后期还可以查同行者的共享箱子（shared trunk）。 |
| 当前穿着 | 在 **Equipment** 里查看实际穿上的装备，穿上后才会获得相应的属性加成或战斗效果。 |
| 换装解锁 | 本机已经开放的人物、部位和外观会跨存档保留，即使当前存档里没有相应装备也可以选。 |
| 赛后纪念物 | 在 **Supplies** 的纪念物里查看，不能穿戴。 |

:::

蓝叶森林的三件夜谈赠礼都属于 Special 装备，主角在 Dressing Room 里没有这一栏。取得方法见 [装备页的连续三晚步骤](equipment.md#blueleaf-gifts)。背包里有没有地图（Map）、是否挂在腰带上，也要和地区地图列表分开看，详见[帮助速查](../help.md#help-state-table)。

<a id="dressing-room-recovery"></a>

## 补收集与旧档 {#列表缺项时按这个顺序核对}

补表情可以读回场景前的普通存档，补剧情外观则要走到相应的剧情节点。错过商店里的衣物时，先看之后还能不能进店购买。如果已离开当地，或错过了只能领取一次的奖励，就读回还能购买或重新选择的普通存档。

从 **THE CATALYST、THE THRUST 或 THE WAGON** 开始，Zhokhar 会加入 Treasure Crew，Zhokhar 和 Binini 也会多出盾落谷的换装选项。这三个起点都不会解锁 [Gallery 入口](../help.md#help-menu)，也不会补开 Crystal Plains 和 ??? 两个分组。

换设备后，即使能读旧档，换装和表情列表也取决于本机保留的解锁和观看记录，详见[回归帮助](../help.md#help-trailmarkers)。
