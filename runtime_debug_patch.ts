// 运行时调试补丁 - 添加到gameViewCmpt.ts中用于调试特效线问题
// 将以下代码临时添加到gameViewCmpt.ts中进行调试

/*
在 throwTools 函数开头添加调试代码：

throwTools(bombType: number = -1, worldPosition: Vec3 = null, isRemainingStep: boolean = false) {
    // === 调试代码开始 ===
    console.log("🚀 throwTools 被调用", { bombType, worldPosition, isRemainingStep });
    console.log("🚀 particlePre 状态:", this.particlePre);
    console.log("🚀 effNode 状态:", this.effNode);

    if (!this.particlePre) {
        console.error("❌ particlePre 未加载！");
        return;
    }
    if (!this.effNode) {
        console.error("❌ effNode 未设置！");
        return;
    }
    // === 调试代码结束 ===

    App.audio.play("rocket_launch_sound")
    let originPos = worldPosition || this.lbStep.worldPosition;
    let p1 = this.effNode.getComponent(UITransform).convertToNodeSpaceAR(originPos);

    // === 调试代码开始 ===
    console.log("🚀 创建particle前", { originPos, p1 });
    // === 调试代码结束 ===

    let particle = instantiate(this.particlePre);

    // === 调试代码开始 ===
    console.log("🚀 particle创建结果:", particle);
    console.log("🚀 particle.children:", particle.children);
    // === 调试代码结束 ===

    this.effNode.addChild(particle);
    particle.setPosition(p1);
    particle.children.forEach(item => {
        console.log("🚀 检查子节点:", item.name, "激活move:", item.name == "move");
        item.active = item.name == "move";
    });

    let item: gridCmpt = this.getRandomBlock();
    if (item) {
        let p2 = this.effNode.getComponent(UITransform).convertToNodeSpaceAR(item.node.worldPosition);

        // === 调试代码开始 ===
        console.log("🚀 开始tween动画", { from: p1, to: p2 });
        // === 调试代码结束 ===

        tween(particle).to(1, { position: p2 }).call(async () => {
            console.log("🚀 tween动画完成");
            particle.destroy();
            let rand = bombType == -1 ? Math.floor(Math.random() * 3) + 8 : bombType;
            item && item.setType(rand);

            // 🎯 只有剩余步数的炸弹才自动爆炸，玩家道具不自动爆炸
            if (item && this.isBomb(item) && isRemainingStep) {
                console.log(`剩余步数炸弹立即爆炸: 位置(${item.h},${item.v}), 类型:${item.type}`);
                await ToolsHelper.delayTime(0.3); // 短暂延迟让玩家看到炸弹
                await this.handleBomb(item, true);
            }
        }).start();
    } else {
        console.error("❌ getRandomBlock 返回null");
    }
}
*/

/*
在五消特效线代码中添加调试：

// 播放全屏消除动画 - 在2555行附近
App.audio.play("rocket_launch_sound");
console.log("🌟 五消特效线开始", { allElements: allElements.length, particlePre: this.particlePre });

for (let element of allElements) {
    console.log("🌟 为元素创建特效线:", element.h, element.v);

    let particle = instantiate(this.particlePre);
    console.log("🌟 particle创建:", particle, particle.children);

    this.effNode.addChild(particle);
    particle.setPosition(one.node.position); // 从第一个五消位置发出粒子

    particle.children.forEach(item => {
        console.log("🌟 激活move子节点:", item.name, item.name == "move");
        item.active = item.name == "move";
    });

    console.log("🌟 开始tween到目标位置:", element.node.position);

    tween(particle).to(0.5, { position: element.node.position }).call(async (particle) => {
        console.log("🌟 五消特效线完成");
        await ToolsHelper.delayTime(0.2);
        particle.destroy();
    }).start();
}
*/