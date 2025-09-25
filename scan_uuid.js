#!/usr/bin/env node
/**
 * UUID扫描验证工具 - 扫描目录中指定UUID的出现次数
 * 用法: node scan_uuid.js <target_dir> [uuid_list.txt|uuid_map.json] [--old-uuids|--new-uuids]
 */

const fs = require('fs');
const path = require('path');

class UUIDScanner {
    constructor() {
        this.stats = {
            filesScanned: 0,
            totalOccurrences: 0,
            uuidOccurrences: {},
            filesByUUID: {}
        };

        // 扫描的文件扩展名
        this.scanExtensions = ['.json', '.js', '.ts', '.scene', '.prefab', '.meta', '.manifest'];
    }

    /**
     * 加载UUID列表
     */
    loadUUIDs(uuidFile, mode = 'old') {
        console.log(`📖 加载UUID列表: ${uuidFile}`);

        if (!fs.existsSync(uuidFile)) {
            throw new Error(`UUID文件不存在: ${uuidFile}`);
        }

        const content = fs.readFileSync(uuidFile, 'utf8');
        let uuids = [];

        try {
            // 尝试作为JSON解析（映射表格式）
            const data = JSON.parse(content);

            if (typeof data === 'object' && !Array.isArray(data)) {
                // 映射表格式 {oldUUID: newUUID, ...}
                if (mode === 'old') {
                    uuids = Object.keys(data);
                    console.log(`✅ 加载 ${uuids.length} 个旧UUID（用于验证是否已替换）`);
                } else {
                    uuids = Object.values(data);
                    console.log(`✅ 加载 ${uuids.length} 个新UUID（用于验证替换结果）`);
                }
            } else if (Array.isArray(data)) {
                // 数组格式 [uuid1, uuid2, ...]
                uuids = data;
                console.log(`✅ 加载 ${uuids.length} 个UUID（数组格式）`);
            }
        } catch (error) {
            // 文本格式，每行一个UUID
            uuids = content.split('\n')
                .map(line => line.trim())
                .filter(line => line && !line.startsWith('#'));
            console.log(`✅ 加载 ${uuids.length} 个UUID（文本格式）`);
        }

        return uuids;
    }

    /**
     * 获取要扫描的文件列表
     */
    getScanFiles(targetDir) {
        const scanFiles = [];

        const walkDir = (dir) => {
            if (!fs.existsSync(dir)) return;

            const files = fs.readdirSync(dir);

            for (const file of files) {
                const fullPath = path.join(dir, file);

                try {
                    const stat = fs.statSync(fullPath);

                    if (stat.isDirectory()) {
                        walkDir(fullPath);
                    } else {
                        const ext = path.extname(file);
                        if (this.scanExtensions.includes(ext)) {
                            scanFiles.push(fullPath);
                        }
                    }
                } catch (error) {
                    // 忽略无法访问的文件
                }
            }
        };

        walkDir(targetDir);
        return scanFiles;
    }

    /**
     * 扫描单个文件
     */
    scanFile(filePath, targetUUIDs) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            let fileOccurrences = 0;

            for (const uuid of targetUUIDs) {
                const regex = new RegExp(uuid, 'g');
                const matches = content.match(regex);

                if (matches && matches.length > 0) {
                    const count = matches.length;

                    // 更新统计
                    this.stats.uuidOccurrences[uuid] = (this.stats.uuidOccurrences[uuid] || 0) + count;

                    // 记录文件信息
                    if (!this.stats.filesByUUID[uuid]) {
                        this.stats.filesByUUID[uuid] = [];
                    }
                    this.stats.filesByUUID[uuid].push({
                        file: filePath,
                        count: count
                    });

                    fileOccurrences += count;
                }
            }

            if (fileOccurrences > 0) {
                console.log(`  📄 ${path.basename(filePath)}: ${fileOccurrences} 处匹配`);
            }

            this.stats.filesScanned++;
            this.stats.totalOccurrences += fileOccurrences;

        } catch (error) {
            console.error(`  ❌ 扫描失败 ${path.basename(filePath)}: ${error.message}`);
        }
    }

    /**
     * 生成扫描报告
     */
    generateReport(targetDir, targetUUIDs, mode) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const reportFile = `uuid_scan_report_${timestamp}.json`;

        // 分析结果
        const foundUUIDs = Object.keys(this.stats.uuidOccurrences).length;
        const notFoundUUIDs = targetUUIDs.filter(uuid => !this.stats.uuidOccurrences[uuid]);

        const report = {
            timestamp: new Date().toISOString(),
            targetDirectory: targetDir,
            scanMode: mode,
            statistics: {
                targetUUIDs: targetUUIDs.length,
                filesScanned: this.stats.filesScanned,
                totalOccurrences: this.stats.totalOccurrences,
                foundUUIDs: foundUUIDs,
                notFoundUUIDs: notFoundUUIDs.length
            },
            results: {
                uuidOccurrences: this.stats.uuidOccurrences,
                filesByUUID: this.stats.filesByUUID,
                notFoundUUIDs: notFoundUUIDs
            }
        };

        fs.writeFileSync(reportFile, JSON.stringify(report, null, 2), 'utf8');

        return { report, reportFile };
    }

    /**
     * 执行扫描
     */
    async execute(targetDir, uuidFile = null, mode = 'old') {
        console.log('🔍 UUID扫描验证工具');
        console.log('=' .repeat(60));
        console.log(`📂 扫描目录: ${targetDir}`);
        console.log(`🎯 扫描模式: ${mode === 'old' ? '旧UUID（验证是否清理）' : '新UUID（验证替换结果）'}`);

        // 检查输入
        if (!fs.existsSync(targetDir)) {
            throw new Error(`目录不存在: ${targetDir}`);
        }

        let targetUUIDs = [];

        if (uuidFile) {
            // 从文件加载UUID
            targetUUIDs = this.loadUUIDs(uuidFile, mode);
        } else {
            // 交互式输入UUID
            console.log('请输入要扫描的UUID（每行一个，空行结束）:');
            // 这里简化处理，实际使用时可以加入交互输入
            throw new Error('请提供UUID文件参数');
        }

        if (targetUUIDs.length === 0) {
            console.log('⚠️  没有要扫描的UUID');
            return;
        }

        // 获取扫描文件
        const scanFiles = this.getScanFiles(targetDir);
        console.log(`📁 找到 ${scanFiles.length} 个目标文件`);

        if (scanFiles.length === 0) {
            console.log('⚠️  没有找到可扫描的文件');
            return;
        }

        // 执行扫描
        console.log(`🔍 开始扫描UUID...`);
        for (const filePath of scanFiles) {
            this.scanFile(filePath, targetUUIDs);
        }

        // 生成报告
        const { report, reportFile } = this.generateReport(targetDir, targetUUIDs, mode);

        // 输出结果
        console.log('\n📊 扫描统计:');
        console.log(`  扫描文件: ${this.stats.filesScanned}`);
        console.log(`  总匹配数: ${this.stats.totalOccurrences}`);
        console.log(`  找到UUID: ${Object.keys(this.stats.uuidOccurrences).length}/${targetUUIDs.length}`);

        console.log('\n🔍 扫描结果:');

        if (mode === 'old') {
            // 验证旧UUID是否清理干净
            if (this.stats.totalOccurrences === 0) {
                console.log('  ✅ 所有旧UUID已清理干净！');
            } else {
                console.log(`  ⚠️  仍有 ${this.stats.totalOccurrences} 处旧UUID残留:`);
                for (const [uuid, count] of Object.entries(this.stats.uuidOccurrences)) {
                    console.log(`    ${uuid}: ${count} 次出现`);
                }
            }
        } else {
            // 验证新UUID是否存在
            console.log(`  📋 新UUID出现情况:`);
            for (const [uuid, count] of Object.entries(this.stats.uuidOccurrences)) {
                console.log(`    ${uuid.substring(0, 8)}...: ${count} 次`);
            }
        }

        // 显示文件详情（前10个）
        if (Object.keys(this.stats.filesByUUID).length > 0) {
            console.log('\n📄 文件详情 (前10个):');
            let shown = 0;
            for (const [uuid, files] of Object.entries(this.stats.filesByUUID)) {
                if (shown >= 10) break;
                console.log(`  ${uuid.substring(0, 8)}...: ${files.length} 个文件`);
                for (const fileInfo of files.slice(0, 3)) {
                    console.log(`    - ${path.basename(fileInfo.file)} (${fileInfo.count}次)`);
                }
                if (files.length > 3) {
                    console.log(`    - ... 还有 ${files.length - 3} 个文件`);
                }
                shown++;
            }
        }

        console.log(`\n📋 详细报告: ${reportFile}`);

        return report;
    }
}

// 命令行执行
if (require.main === module) {
    const args = process.argv.slice(2);

    if (args.length < 1) {
        console.log('用法: node scan_uuid.js <target_dir> [uuid_file] [--old-uuids|--new-uuids]');
        console.log('');
        console.log('参数:');
        console.log('  target_dir     要扫描的目录');
        console.log('  uuid_file      UUID列表文件 (.txt) 或映射表 (.json)');
        console.log('  --old-uuids    扫描旧UUID（验证是否清理，默认）');
        console.log('  --new-uuids    扫描新UUID（验证替换结果）');
        console.log('');
        console.log('示例:');
        console.log('  # 验证构建包中是否还有旧UUID');
        console.log('  node scan_uuid.js ./build/wechat-game uuid_map_20250925_162504.json --old-uuids');
        console.log('');
        console.log('  # 验证构建包中新UUID的出现情况');
        console.log('  node scan_uuid.js ./build/wechat-game uuid_map_20250925_162504.json --new-uuids');
        console.log('');
        console.log('  # 扫描源码中的UUID情况');
        console.log('  node scan_uuid.js ./assets uuid_list.txt');
        process.exit(1);
    }

    const targetDir = args[0];
    let uuidFile = null;
    let mode = 'old';

    // 解析参数
    for (let i = 1; i < args.length; i++) {
        const arg = args[i];
        if (arg === '--old-uuids') {
            mode = 'old';
        } else if (arg === '--new-uuids') {
            mode = 'new';
        } else if (!arg.startsWith('--')) {
            uuidFile = arg;
        }
    }

    const scanner = new UUIDScanner();

    scanner.execute(targetDir, uuidFile, mode)
        .then(report => {
            console.log('\n🎉 UUID扫描完成！');

            if (mode === 'old' && report.statistics.totalOccurrences === 0) {
                console.log('✅ 验证通过：所有旧UUID已清理！');
            } else if (mode === 'old' && report.statistics.totalOccurrences > 0) {
                console.log('⚠️  警告：仍有旧UUID残留，需要进一步处理');
            } else {
                console.log(`ℹ️  新UUID扫描完成，发现 ${report.statistics.totalOccurrences} 处引用`);
            }
        })
        .catch(error => {
            console.error('\n❌ 扫描失败:');
            console.error(error.message);
            process.exit(1);
        });
}

module.exports = UUIDScanner;