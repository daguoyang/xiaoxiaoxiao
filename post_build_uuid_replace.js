#!/usr/bin/env node
/**
 * 构建后UUID替换工具 - 在build目录中替换UUID生成审核包
 * 用法: node post_build_uuid_replace.js <build_dir> <uuid_map.json>
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class PostBuildUUIDReplacer {
    constructor() {
        this.stats = {
            filesProcessed: 0,
            filesModified: 0,
            totalReplacements: 0,
            replacementsByFile: {},
            errors: []
        };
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
        console.log(`✅ 加载 ${Object.keys(mapping).length} 个UUID映射`);

        return mapping;
    }

    /**
     * 获取需要处理的文件列表
     */
    getTargetFiles(buildDir) {
        const targetExtensions = ['.json', '.js', '.scene', '.prefab', '.manifest'];
        const targetFiles = [];

        const walkDir = (dir) => {
            const files = fs.readdirSync(dir);

            for (const file of files) {
                const fullPath = path.join(dir, file);
                const stat = fs.statSync(fullPath);

                if (stat.isDirectory()) {
                    walkDir(fullPath);
                } else {
                    const ext = path.extname(file);
                    if (targetExtensions.includes(ext)) {
                        targetFiles.push(fullPath);
                    }
                }
            }
        };

        walkDir(buildDir);
        return targetFiles;
    }

    /**
     * 创建备份
     */
    createBackup(buildDir) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const backupDir = `${buildDir}_backup_${timestamp}`;

        console.log(`📦 创建构建备份: ${backupDir}`);
        this.copyDirectory(buildDir, backupDir);

        return backupDir;
    }

    /**
     * 复制目录（用于备份）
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
    replaceUUIDsInFile(filePath, mapping) {
        try {
            const originalContent = fs.readFileSync(filePath, 'utf8');
            let newContent = originalContent;
            let fileReplacements = 0;

            // 逐个替换所有旧UUID
            for (const [oldUUID, newUUID] of Object.entries(mapping)) {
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
                this.stats.replacementsByFile[filePath] = fileReplacements;

                console.log(`  ✅ ${path.basename(filePath)}: ${fileReplacements} 处替换`);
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
     * 验证替换结果
     */
    validateReplacements(buildDir, mapping) {
        console.log(`🔍 验证替换结果...`);

        const oldUUIDs = Object.keys(mapping);
        const remainingUUIDs = {};

        const targetFiles = this.getTargetFiles(buildDir);

        for (const filePath of targetFiles) {
            try {
                const content = fs.readFileSync(filePath, 'utf8');

                for (const oldUUID of oldUUIDs) {
                    const count = (content.match(new RegExp(oldUUID, 'g')) || []).length;
                    if (count > 0) {
                        if (!remainingUUIDs[oldUUID]) {
                            remainingUUIDs[oldUUID] = [];
                        }
                        remainingUUIDs[oldUUID].push({
                            file: filePath,
                            count: count
                        });
                    }
                }
            } catch (error) {
                // 忽略读取错误的文件
            }
        }

        return remainingUUIDs;
    }

    /**
     * 生成替换报告
     */
    generateReport(buildDir, mapping, remainingUUIDs, backupDir) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const reportFile = `uuid_replace_report_${timestamp}.json`;

        const report = {
            timestamp: new Date().toISOString(),
            buildDirectory: buildDir,
            backupDirectory: backupDir,
            mappingFile: 'uuid_map.json',
            statistics: {
                totalUUIDs: Object.keys(mapping).length,
                filesProcessed: this.stats.filesProcessed,
                filesModified: this.stats.filesModified,
                totalReplacements: this.stats.totalReplacements,
                errors: this.stats.errors.length
            },
            validation: {
                remainingOldUUIDs: Object.keys(remainingUUIDs).length,
                isFullyReplaced: Object.keys(remainingUUIDs).length === 0
            },
            details: {
                replacementsByFile: this.stats.replacementsByFile,
                errors: this.stats.errors,
                remainingUUIDs: remainingUUIDs
            }
        };

        fs.writeFileSync(reportFile, JSON.stringify(report, null, 2), 'utf8');

        return { report, reportFile };
    }

    /**
     * 执行替换流程
     */
    async execute(buildDir, mappingFile) {
        console.log('🚀 构建后UUID替换工具');
        console.log('=' .repeat(60));
        console.log(`📂 构建目录: ${buildDir}`);
        console.log(`📋 映射文件: ${mappingFile}`);

        // 检查输入
        if (!fs.existsSync(buildDir)) {
            throw new Error(`构建目录不存在: ${buildDir}`);
        }

        // 加载映射表
        const mapping = this.loadUUIDMapping(mappingFile);

        // 创建备份
        const backupDir = this.createBackup(buildDir);

        // 获取目标文件
        const targetFiles = this.getTargetFiles(buildDir);
        console.log(`📁 找到 ${targetFiles.length} 个目标文件`);

        // 执行替换
        console.log(`🔧 开始替换UUID...`);
        for (const filePath of targetFiles) {
            this.replaceUUIDsInFile(filePath, mapping);
        }

        // 验证替换
        const remainingUUIDs = this.validateReplacements(buildDir, mapping);

        // 生成报告
        const { report, reportFile } = this.generateReport(buildDir, mapping, remainingUUIDs, backupDir);

        // 输出结果
        console.log('\n📊 替换统计:');
        console.log(`  处理文件: ${this.stats.filesProcessed}`);
        console.log(`  修改文件: ${this.stats.filesModified}`);
        console.log(`  总替换数: ${this.stats.totalReplacements}`);
        console.log(`  错误数量: ${this.stats.errors.length}`);

        console.log('\n🔍 验证结果:');
        if (Object.keys(remainingUUIDs).length === 0) {
            console.log('  ✅ 所有旧UUID已成功替换！');
        } else {
            console.log(`  ⚠️  仍有 ${Object.keys(remainingUUIDs).length} 个旧UUID残留`);
            for (const [uuid, occurrences] of Object.entries(remainingUUIDs)) {
                console.log(`    ${uuid}: ${occurrences.length} 个文件`);
            }
        }

        console.log(`\n📋 详细报告: ${reportFile}`);
        console.log(`📦 构建备份: ${backupDir}`);

        return report;
    }
}

// 命令行执行
if (require.main === module) {
    const args = process.argv.slice(2);

    if (args.length !== 2) {
        console.log('用法: node post_build_uuid_replace.js <build_dir> <uuid_map.json>');
        console.log('');
        console.log('示例:');
        console.log('  node post_build_uuid_replace.js ./build/wechat-game uuid_map_20250925_162504.json');
        process.exit(1);
    }

    const [buildDir, mappingFile] = args;
    const replacer = new PostBuildUUIDReplacer();

    replacer.execute(buildDir, mappingFile)
        .then(report => {
            console.log('\n🎉 构建后UUID替换完成！');
            if (report.validation.isFullyReplaced) {
                console.log('✅ 审核包已生成，可以上传审核！');
            } else {
                console.log('⚠️  部分UUID未完全替换，请检查报告');
            }
        })
        .catch(error => {
            console.error('\n❌ 替换失败:');
            console.error(error.message);
            process.exit(1);
        });
}

module.exports = PostBuildUUIDReplacer;