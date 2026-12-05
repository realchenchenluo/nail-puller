(() => {
  "use strict";

  window.NailCampaign = [
    {
      title: "路边练习钉", material: "砂石路面", skin: "gravel", tool: "pliers",
      objective: "用钢丝钳左右摇松，再向上拔出。",
      guide: "按住钉头 · 左右摇到完全松动",
      nails: [
        ["round", .49, .57, 1.38, 80, 30],
      ],
    },
    {
      title: "补丁街角", material: "修补水泥", skin: "patch", tool: "locking",
      objective: "用大力钳夹紧歪钉，留意红区，分段上拔。",
      guide: "短拉一段 · 进红区前松手",
      nails: [
        ["bent", .46, .52, 1.27, 142, 70],
        ["bolt", .73, .68, 1.03, 177, 83],
      ],
    },
    {
      title: "裂缝里的扁钉", material: "开裂水泥", skin: "cracked", tool: "pry",
      objective: "换撬钉杆插进贴地钉帽下，摇松后分段撬起。",
      guide: "贴地扁钉 · 用撬钉杆卡住钉帽",
      nails: [
        ["flush", .46, .51, 1.34, 182, 78],
        ["flush", .26, .72, 1.16, 220, 94],
      ],
    },
    {
      title: "工地接缝", material: "接缝混凝土", skin: "seam", tool: "jack",
      objective: "用拔钉器短拉深埋地栓，再为其余钉子换上合适的工具。",
      guide: "深埋地栓 · 每次短拉，松手再夹",
      nails: [
        ["anchor", .5, .51, 1.3, 270, 112],
        ["bent", .24, .71, 1.14, 218, 89],
        ["flush", .75, .68, 1.15, 235, 91],
      ],
    },
    {
      title: "仓库钉子户", material: "锈蚀底板", skin: "depot", tool: "pliers",
      objective: "同一颗锈死的地栓，按工序来回切换四件工具。",
      nails: [
        ["anchor", .48, .59, 1.56, 0, 140, "多层膨胀地栓", "钉帽贴着底板，套筒深埋在水泥里。"],
      ],
      steps: [
        { tool: "pry", action: "pull", name: "撬起贴地钉帽", target: 16, limit: 46 },
        { tool: "pliers", action: "rock", name: "摇碎外圈锈层", resistance: 147 },
        { tool: "locking", action: "pull", name: "夹住钉杆短提", target: 49, limit: 47 },
        { tool: "jack", action: "pull", name: "拉起第一层套筒", target: 83, limit: 37 },
        { tool: "locking", action: "rock", name: "摇松内层套筒", resistance: 231 },
        { tool: "jack", action: "pull", name: "分段拔出地栓", target: 140, limit: 35 },
      ],
    },
  ];
})();
