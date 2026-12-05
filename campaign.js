(() => {
  "use strict";

  const rock = (tool, resistance, name = "左右摇松") => ({ tool, action: "rock", resistance, name });
  const pull = (tool, target, limit, name = "分段上拔", extra = {}) => ({ tool, action: "pull", target, limit, name, ...extra });
  const pry = (target, limit, name = "下压撬起钉帽", extra = {}) => ({ tool: "pry", action: "lever", target, limit, name, ...extra });
  const turn = (target, turns, name = "顺时针旋出断钉") => ({ tool: "extractor", action: "twist", target, turns, name });
  const hit = (target, stroke, lift, name = "冲拔锈住的钉杆") => ({ tool: "slide", action: "snap", target, stroke, lift, name });
  const pump = (target, lift, pumps, name = "来回泵压顶升", extra = {}) => ({ tool: "hydraulic", action: "pump", target, lift, pumps, name, ...extra });
  const nail = (kind, x, y, size, name, note, steps, exposed) =>
    [kind, x, y, size, 0, steps.at(-1).target, name, note, steps, exposed];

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
    {
      title: "旧木台", material: "木板拼缝", skin: "timber", tool: "pry",
      objective: "从下压撬柄开始，先抬起钉帽，再换钢丝钳保护木料。",
      nails: [
        nail("flush", .46, .55, 1.32, "沉头木钉", "钉帽压进木纹，只能从底下撬开。", [
          pry(20, 44), rock("pliers", 92, "摇开两侧木纤维"), pull("pliers", 56, 57),
        ]),
        nail("barbed", .74, .7, 1.1, "木工倒刺钉", "钉杆的倒齿抓住了木纤维，只能一截截脱开。", [
          rock("pliers", 133, "摇开木纤维"), pull("pliers", 50, 34, "避开倒刺，分段短拉"),
        ]),
      ],
    },
    {
      title: "瓷砖过道", material: "旧釉面砖", skin: "tile", tool: "pry",
      objective: "薄砖边只能小幅撬动，抬起后用大力钳短拉。",
      nails: [
        nail("flush", .49, .57, 1.27, "砖缝扁钉", "钉帽靠着瓷砖边，注意较窄的红区。", [
          pry(22, 27, "贴着砖缝轻撬"), pull("locking", 77, 31, "锁口后多次短拉"),
        ]),
        nail("square", .23, .73, 1.1, "斜插方锻钉", "方杆卡在斜缝里，锁住两面再摇松。", [
          rock("locking", 170, "夹住方头左右摇"), pull("locking", 80, 36),
        ]),
      ],
    },
    {
      title: "废弃接线盒", material: "凹陷水泥", skin: "patch", tool: "extractor",
      objective: "解锁螺纹取出器，绕钉头顺时针划圈，旋出断在孔里的钉。",
      nails: [
        nail("stud", .48, .53, 1.32, "断头螺柱", "钳子够不到断面，取出器能咬住内孔。", [
          turn(42, 1.25), pull("locking", 81, 39, "夹住露出的钉杆"),
        ]),
      ],
    },
    {
      title: "雨后斜坡", material: "坡面混凝土", skin: "seam", tool: "locking",
      objective: "把斜钉摇松后沿竖直方向上拔，拖得太偏会打滑。",
      nails: [
        nail("bent", .46, .55, 1.3, "偏斜地钉", "侧向力会把钉杆压回缝里。", [
          rock("locking", 211), pull("locking", 97, 39, "沿竖直方向短拉", { alignment: 14 }),
        ]),
        nail("bolt", .75, .69, 1.07, "坡脚地栓", "沉得深，要用拔钉器顶直。", [
          pull("jack", 112, 36, "对准钉杆短拉", { alignment: 12 }),
        ]),
      ],
    },
    {
      title: "检修轨道", material: "磨损地坪", skin: "track", tool: "slide",
      objective: "解锁滑锤，拉满行程才会撞击。每次撞击后松手再来。",
      nails: [
        nail("bolt", .48, .55, 1.36, "轨枕锈销", "锈层卡得太紧，需要连续几次冲击。", [
          hit(54, 46, 19), pull("jack", 104, 36, "上提松脱的轨枕销"),
        ]),
        nail("ring", .24, .72, 1.1, "环头定位销", "滑锤扣住拉环就能直接冲拔。", [
          hit(76, 48, 22, "扣住拉环，多次冲拔"),
        ]),
      ],
    },
    {
      title: "双套筒地脚", material: "嵌入式底板", skin: "depot", tool: "extractor",
      objective: "先旋出内螺杆，再锁住外套筒，最后沿轴线逐段上拔。",
      nails: [
        nail("sleeved", .49, .56, 1.46, "双套筒地栓", "内杆和外套筒各自咬死，得分开处理。", [
          turn(30, 1.7, "旋退内螺杆"), rock("locking", 235, "摇松外套筒"),
          pull("jack", 126, 35, "短拉拔出双套筒", { alignment: 15 }),
        ], 11),
      ],
    },
    {
      title: "模具车间", material: "重型地坪", skin: "track", tool: "hydraulic",
      objective: "解锁液压拔桩器，下压并回位才能顶升。油压进红区前松手泄压。",
      nails: [
        nail("sleeved", .5, .55, 1.55, "分瓣模具地脚桩", "分瓣套筒顶住坑壁，要用液压逐段顶升。", [
          pump(112, 19, 3, "下压回位，分次顶升"),
        ]),
      ],
    },
    {
      title: "受困井盖", material: "铸铁盖板", skin: "depot", tool: "pry",
      objective: "井盖两侧互相顶住。先把两侧钉帽都撬起，再分别拔出。",
      nails: [
        nail("anchor", .34, .54, 1.28, "左侧盖板销", "右侧钉帽抬起后，左侧才能顶升。", [
          pry(19, 34, "抬起左侧钉帽"), pump(96, 17, 2, "分次顶升左销", { needs: 1 }),
        ], 10),
        nail("ring", .68, .66, 1.28, "右侧盖板环销", "左侧钉帽抬起后，右侧才能冲拔。", [
          pry(19, 34, "抬起右侧钉帽"), { ...hit(91, 52, 18, "冲拔右侧盖板销"), needs: 0 },
        ], 10),
      ],
    },
    {
      title: "铆接桥板", material: "风化桥板", skin: "depot", tool: "extractor",
      objective: "旋松锁芯、冲击拆铆，再把套筒顶出。压杆每两次就要泄压。",
      nails: [
        nail("rivet", .5, .58, 1.52, "闷头铆接锁销", "蘑菇形铆帽下有翻边，先旋松内芯再冲开锈箍。", [
          turn(29, 1.85, "旋松内侧锁芯"), hit(68, 55, 14, "逐次冲开两道锈箍"),
          pump(135, 16, 2, "顶出铆接套筒"),
        ], 10),
      ],
    },
    {
      title: "重型总装台", material: "总装基座", skin: "track", tool: "pry",
      objective: "同一颗复合地桩考验七件工具，从小心开口到最后分次顶升。",
      nails: [
        nail("anchor", .49, .6, 1.62, "复合地桩", "每层有不同的卡点，按工序处理。", [
          pry(16, 28, "轻撬底部开口"), rock("pliers", 205, "摇碎细钉外圈锈壳"),
          turn(46, 2, "旋出断头锁芯"), pull("locking", 68, 29, "锁住接头短提", { alignment: 12 }),
          hit(106, 57, 13, "冲开深层锈箍"), pull("jack", 130, 31, "对准轴线提起套筒", { alignment: 11 }),
          pump(183, 13, 2, "泄压换段，顶出主桩"),
        ], 8),
      ],
    },
  ];
})();
