#!/usr/bin/env node
/**
 * 源码分批UUID替换工具 - 在源码中分批替换UUID
 * 用法: node replace_uuids_in_source.js <project_root> <uuid_map.json> [batch_size] [uuid_list.txt]
 */

const fs = require('fs');
const path = require('path');

class SourceUUIDReplacer {
    constructor() {
        this.stats = {
            filesProcessed: 0,
            filesModified: 0,
            totalReplacements: 0,
            uuidsProcessed: 0,
            errors: []
        };

        // 源码文件扩展名
        this.sourceExtensions = ['.meta', '.prefab', '.scene', '.json', '.ts', '.js'];
    }

    /**
     * 加载UUID映射表
     */
    loadUUIDMapping(mappingFile) {
        console.log(`📖 加载映射表: ${mappingFile}`);

        if (!fs.existsSync(mappingFile)) {
            throw new Error(`映射文件不存在: ${mappingFile}`);
        }

        const mapping = JSON.parse(fs.readFileSync(mappingFile, 'utf8'));
        console.log(`✅ 映射表包含 ${Object.keys(mapping).length} 个UUID`);

        return mapping;
    }

    /**
     * 加载批次UUID列表
     */
    loadBatchUUIDs(uuidListFile) {
        if (!uuidListFile || !fs.existsSync(uuidListFile)) {
            return null;
        }

        console.log(`📋 加载批次UUID列表: ${uuidListFile}`);
        const content = fs.readFileSync(uuidListFile, 'utf8');
        const uuids = content.split('\n')
            .map(line => line.trim())
            .filter(line => line && !line.startsWith('#'));

        console.log(`✅ 批次包含 ${uuids.length} 个UUID`);
        return uuids;
    }

    /**
     * 选择本次处理的UUID
     */
    selectUUIDs(mapping, batchSize, batchUUIDs) {
        let selectedUUIDs = {};

        if (batchUUIDs) {
            // 使用指定的UUID列表
            for (const uuid of batchUUIDs) {
                if (mapping[uuid]) {
                    selectedUUIDs[uuid] = mapping[uuid];
                }
            }
        } else {
            // 自动选择前N个UUID
            const allUUIDs = Object.keys(mapping);
            const selected = allUUIDs.slice(0, batchSize);

            for (const uuid of selected) {
                selectedUUIDs[uuid] = mapping[uuid];
            }
        }

        console.log(`🎯 本次处理 ${Object.keys(selectedUUIDs).length} 个UUID`);
        return selectedUUIDs;
    }

    /**
     * 获取源码文件列表
     */
    getSourceFiles(projectRoot) {
        const sourceFiles = [];
        const assetsDir = path.join(projectRoot, 'assets');

        const walkDir = (dir) => {
            if (!fs.existsSync(dir)) return;

            const files = fs.readdirSync(dir);

            for (const file of files) {
                const fullPath = path.join(dir, file);
                const stat = fs.statSync(fullPath);

                if (stat.isDirectory()) {
                    walkDir(fullPath);
                } else {
                    const ext = path.extname(file);
                    if (this.sourceExtensions.includes(ext)) {
                        sourceFiles.push(fullPath);
                    }
                }
            }
        };

        walkDir(assetsDir);
        return sourceFiles;
    }

    /**
     * 创建源码备份快照
     */
    createSnapshot(projectRoot, selectedUUIDs) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const snapshotDir = path.join(projectRoot, `source_snapshot_${timestamp}`);

        console.log(`📸 创建源码快照: ${path.basename(snapshotDir)}`);

        // 只备份assets目录
        const assetsDir = path.join(projectRoot, 'assets');
        const backupAssetsDir = path.join(snapshotDir, 'assets');

        this.copyDirectory(assetsDir, backupAssetsDir);

        // 保存本次处理的UUID列表
        const uuidListFile = path.join(snapshotDir, 'processed_uuids.json');
        fs.writeFileSync(uuidListFile, JSON.stringify({
            timestamp: timestamp,
            uuids: selectedUUIDs
        }, null, 2), 'utf8');

        return snapshotDir;
    }

    /**
     * 复制目录
     */
    copyDirectory(src, dest) {
        if (!fs.existsSync(dest)) {
            fs.mkdirSync(dest, { recursive: true });
        }

        const files = fs.readdirSync(src);

        for (const file of files) {
            const srcPath = path.join(src, file);
            const destPath = path.join(dest, file);
            const stat = fs.statSync(srcPath);

            if (stat.isDirectory()) {
                this.copyDirectory(srcPath, destPath);
            } else {
                fs.copyFileSync(srcPath, destPath);
            }
        }
    }

    /**
     * 替换单个文件中的UUID
     */
    replaceUUIDsInFile(filePath, selectedUUIDs) {
        try {
            const originalContent = fs.readFileSync(filePath, 'utf8');
            let newContent = originalContent;
            let fileReplacements = 0;

            // 逐个替换选中的UUID
            for (const [oldUUID, newUUID] of Object.entries(selectedUUIDs)) {
                const regex = new RegExp(oldUUID, 'g');
                const matches = newContent.match(regex);

                if (matches) {
                    newContent = newContent.replace(regex, newUUID);
                    fileReplacements += matches.length;
                }
            }

            // 如果有修改，写入文件
            if (fileReplacements > 0) {
                fs.writeFileSync(filePath, newContent, 'utf8');
                this.stats.filesModified++;
                this.stats.totalReplacements += fileReplacements;

                console.log(`  ✅ ${path.relative(process.cwd(), filePath)}: ${fileReplacements} 处替换`);
            }

            this.stats.filesProcessed++;

        } catch (error) {
            this.stats.errors.push({
                file: filePath,
                error: error.message
            });
            console.error(`  ❌ ${path.basename(filePath)}: ${error.message}`);
        }
    }

    /**
     * 清理缓存目录
     */
    cleanCaches(projectRoot) {
        const cacheDirs = ['library', 'temp'];
        let cleaned = [];

        for (const cacheDir of cacheDirs) {
            const cachePath = path.join(projectRoot, cacheDir);

            if (fs.existsSync(cachePath)) {
                this.removeDirectory(cachePath);
                cleaned.push(cacheDir);
                console.log(`  🗑️  删除 ${cacheDir}/`);
            }
        }

        return cleaned;
    }

    /**
     * 删除目录
     */
    removeDirectory(dir) {
        if (fs.existsSync(dir)) {
            fs.rmSync(dir, { recursive: true, force: true });
        }
    }

    /**
     * 生成处理报告
     */
    generateReport(projectRoot, selectedUUIDs, snapshotDir) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const reportFile = path.join(projectRoot, `source_replace_report_${timestamp}.json`);

        const report = {
            timestamp: new Date().toISOString(),
            projectRoot: projectRoot,
            snapshot: snapshotDir,
            statistics: {
                uuidsInBatch: Object.keys(selectedUUIDs).length,
                filesProcessed: this.stats.filesProcessed,
                filesModified: this.stats.filesModified,
                totalReplacements: this.stats.totalReplacements,
                errors: this.stats.errors.length
            },
            processedUUIDs: selectedUUIDs,
            errors: this.stats.errors
        };

        fs.writeFileSync(reportFile, JSON.stringify(report, null, 2), 'utf8');

        return { report, reportFile };
    }

    /**
     * 执行源码替换
     */
    async execute(projectRoot, mappingFile, batchSize = 20, uuidListFile = null) {
        console.log('🔧 源码分批UUID替换工具');
        console.log('=' .repeat(60));
        console.log(`📂 项目根目录: ${projectRoot}`);
        console.log(`📋 映射文件: ${mappingFile}`);
        console.log(`📦 批次大小: ${batchSize}`);

        // 检查输入
        if (!fs.existsSync(projectRoot)) {
            throw new Error(`项目目录不存在: ${projectRoot}`);
        }

        // 加载映射表和批次列表
        const mapping = this.loadUUIDMapping(mappingFile);
        const batchUUIDs = this.loadBatchUUIDs(uuidListFile);

        // 选择本次处理的UUID
        const selectedUUIDs = this.selectUUIDs(mapping, batchSize, batchUUIDs);

        if (Object.keys(selectedUUIDs).length === 0) {
            console.log('⚠️  没有需要处理的UUID');
            return;
        }

        // 创建快照
        const snapshotDir = this.createSnapshot(projectRoot, selectedUUIDs);

        // 获取源码文件
        const sourceFiles = this.getSourceFiles(projectRoot);
        console.log(`📁 找到 ${sourceFiles.length} 个源码文件`);

        // 执行替换
        console.log(`🔧 开始替换UUID...`);
        for (const filePath of sourceFiles) {
            this.replaceUUIDsInFile(filePath, selectedUUIDs);
        }

        // 清理缓存
        console.log(`🧹 清理缓存...`);
        const cleanedCaches = this.cleanCaches(projectRoot);

        // 生成报告
        const { report, reportFile } = this.generateReport(projectRoot, selectedUUIDs, snapshotDir);

        // 输出结果
        console.log('\n📊 替换统计:');
        console.log(`  处理UUID: ${Object.keys(selectedUUIDs).length}`);
        console.log(`  处理文件: ${this.stats.filesProcessed}`);
        console.log(`  修改文件: ${this.stats.filesModified}`);
        console.log(`  总替换数: ${this.stats.totalReplacements}`);
        console.log(`  错误数量: ${this.stats.errors.length}`);

        console.log('\n🧹 缓存清理:');
        if (cleanedCaches.length > 0) {
            console.log(`  ✅ 清理: ${cleanedCaches.join(', ')}`);
        } else {
            console.log(`  ℹ️  无需清理缓存`);
        }

        console.log(`\n📋 处理报告: ${path.basename(reportFile)}`);
        console.log(`📸 源码快照: ${path.basename(snapshotDir)}`);

        console.log('\n⚠️  重要提醒:');
        console.log('1. 请重启 Cocos Creator');
        console.log('2. 等待项目重新导入完成');
        console.log('3. 测试游戏功能是否正常');
        console.log('4. 如有问题，从快照中恢复');

        return report;
    }
}

// 命令行执行
if (require.main === module) {
    const args = process.argv.slice(2);

    if (args.length < 2) {
        console.log('用法: node replace_uuids_in_source.js <project_root> <uuid_map.json> [batch_size] [uuid_list.txt]');
        console.log('');
        console.log('参数:');
        console.log('  project_root   项目根目录');
        console.log('  uuid_map.json  UUID映射表文件');
        console.log('  batch_size     批次大小 (默认: 20)');
        console.log('  uuid_list.txt  指定UUID列表文件 (可选)');
        console.log('');
        console.log('示例:');
        console.log('  node replace_uuids_in_source.js . uuid_map_20250925_162504.json 30');
        console.log('  node replace_uuids_in_source.js . uuid_map_20250925_162504.json 20 batch1_uuids.txt');
        process.exit(1);
    }

    const projectRoot = args[0];
    const mappingFile = args[1];
    const batchSize = parseInt(args[2]) || 20;
    const uuidListFile = args[3];

    const replacer = new SourceUUIDReplacer();

    replacer.execute(projectRoot, mappingFile, batchSize, uuidListFile)
        .then(report => {
            console.log('\n🎉 源码UUID替换完成！');
            console.log('请按提醒步骤操作：重启Creator -> 测试功能');
        })
        .catch(error => {
            console.error('\n❌ 替换失败:');
            console.error(error.message);
            process.exit(1);
        });
}

module.exports = SourceUUIDReplacer;