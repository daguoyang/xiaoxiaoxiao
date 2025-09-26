// 碎片掉落特效调试补丁
// 临时添加到 gameViewCmpt.ts 中的消除代码段（第1063行附近）

/*
找到这段代码（大约1061-1065行）：

                    let particle = instantiate(this.particlePre);
                    this.effNode.addChild(particle);
                    particle.children.forEach(item => {
                        item.active = +item.name == ele.type;
                    })

替换为带调试的版本：

                    let particle = instantiate(this.particlePre);
                    console.log("💥 创建碎片掉落粒子", {
                        eleType: ele.type,
                        particlePre: this.particlePre,
                        particle: particle,
                        childrenCount: particle.children.length
                    });

                    this.effNode.addChild(particle);
                    particle.children.forEach(item => {
                        const shouldActivate = +item.name == ele.type;
                        console.log("💥 检查子节点激活", {
                            nodeName: item.name,
                            nodeNameAsNumber: +item.name,
                            eleType: ele.type,
                            shouldActivate: shouldActivate
                        });
                        item.active = shouldActivate;
                    });

                    console.log("💥 粒子位置设置", {
                        elementPos: this.blockPosArr[ele.h][ele.v],
                        elementHV: { h: ele.h, v: ele.v }
                    });
*/

// 如果看到控制台没有任何 💥 开头的消息，说明这段代码根本没有执行
// 如果看到消息但 shouldActivate 都是 false，说明粒子节点名称与元素类型不匹配
// 如果看到 shouldActivate 为 true 但仍然看不到效果，说明粒子系统配置有问题