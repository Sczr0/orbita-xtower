export const planetData = [
    {
        name: "Sun",
        displayName: "太阳",
        type: "star",
        radius: 10,
        distance: 0,
        speed: 0,
        // color: 0xffaa00, // 橙黄色
        particles: 15000, // 增加粒子数以实现高密度
        description: "太阳是太阳系的中心恒星，占太阳系总质量的99.86%。它是一个近乎完美的热等离子体球体，通过核心的核聚变反应产生能量，以光和热的形式辐射出去。"
    },
    {
        name: "Mercury",
        displayName: "水星",
        type: "rocky",
        radius: 2,
        distance: 20,
        speed: 0.04,
        // color: 0xaaaaaa, // 灰色
        particles: 800,
        description: "水星是太阳系中最小的行星，也是最接近太阳的行星。它的表面布满陨石坑，外观与月球相似。由于没有大气层调节温度，昼夜温差极大。"
    },
    {
        name: "Venus",
        displayName: "金星",
        type: "rocky",
        radius: 3,
        distance: 30,
        speed: 0.015,
        // color: 0xe3bb76, // 淡黄色
        particles: 1200,
        description: "金星是离太阳第二近的行星，大小和质量与地球相似。它拥有浓厚的大气层，主要由二氧化碳组成，产生强烈的温室效应，使其成为太阳系中最热的行星。"
    },
    {
        name: "Earth",
        displayName: "地球",
        type: "rocky",
        radius: 3.2,
        distance: 45,
        speed: 0.01,
        // color: 0x22aaff, // 蓝色
        particles: 1500,
        description: "地球是我们居住的星球，也是目前已知唯一孕育生命的星球。它拥有液态水覆盖的表面和富含氧气的大气层，处于适居带内。"
    },
    {
        name: "Mars",
        displayName: "火星",
        type: "rocky",
        radius: 2.5,
        distance: 60,
        speed: 0.008,
        // color: 0xff4422, // 红色
        particles: 1000,
        description: "火星被称为“红色星球”，因其表面的氧化铁而呈现红色。它拥有太阳系最高的山峰奥林帕斯山和最大的峡谷水手号峡谷。"
    },
    {
        name: "Jupiter",
        displayName: "木星",
        type: "gas",
        radius: 7,
        distance: 85,
        speed: 0.004,
        // color: 0xd9b38c, // 褐黄色
        particles: 4000, // 增加粒子数以支持带状分布
        description: "木星是太阳系最大的行星，是一颗气态巨行星。它最著名的特征是大红斑，一个持续了至少几百年的巨大风暴。"
    },
    {
        name: "Saturn",
        displayName: "土星",
        type: "gas",
        radius: 6,
        distance: 110,
        speed: 0.003,
        // color: 0xf4d03f, // 金黄色
        particles: 3500,
        hasRing: true,
        description: "土星以其壮观的行星环系统而闻名，主要由冰粒和岩石碎片组成。它也是一颗气态巨行星，密度甚至小于水。"
    },
    {
        name: "Uranus",
        displayName: "天王星",
        type: "ice",
        radius: 4.5,
        distance: 135,
        speed: 0.002,
        // color: 0x4fd1c5, // 青色
        particles: 2500,
        description: "天王星是一颗冰巨星，大气中含有甲烷，使其呈现蓝绿色。它的自转轴倾斜角度极大，几乎是“躺着”绕太阳公转。"
    },
    {
        name: "Neptune",
        displayName: "海王星",
        type: "ice",
        radius: 4.4,
        distance: 160,
        speed: 0.001,
        // color: 0x3b82f6, // 深蓝色
        particles: 2500,
        description: "海王星是太阳系最远的行星，也是一颗冰巨星。它拥有太阳系最强烈的风暴，风速可达超音速。"
    }
];