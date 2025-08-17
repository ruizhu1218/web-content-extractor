// 后端服务示例 (Node.js + Express)
const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const cors = require('cors');
const app = express();

// 检测当前环境
const isDevelopment = process.env.NODE_ENV === 'development';
// 或者使用下面的方式，根据需求选择一种
// const isDevelopment = process.env.IS_DEVELOPMENT === 'true';

// 根据环境做不同的处理
if (isDevelopment) {
  console.log('运行在开发环境');
  // 开发环境特有的配置可以在这里添加
} else {
  console.log('运行在生产环境');
  // 生产环境特有的配置可以在这里添加
}

// 中间件
app.use(cors());
app.use(express.json());

// 提取网页内容的API端点
app.post('/api/extract', async (req, res) => {
    try {
        const { url } = req.body;
        
        // 验证URL
        if (!url) {
            return res.status(400).json({ error: '请提供网页链接' });
        }
        
        // 获取网页内容
        const response = await axios.get(url);
        const html = response.data;
        
        // 使用cheerio解析HTML
        const $ = cheerio.load(html);
        
        // 提取标题
        const title = $('title').text().trim() || '无标题';
        
        // 智能提取正文内容（这里是简化版，实际应用中可能需要更复杂的逻辑）
        // 尝试常见的文章容器选择器
        const contentSelectors = [
            '.article-content', 
            '.post-content', 
            '.entry-content',
            '#content',
            '.main-content',
            'article'
        ];
        
        let contentElement = null;
        
        // 尝试找到最合适的内容容器
        for (const selector of contentSelectors) {
            const element = $(selector);
            if (element.length && element.text().length > 100) {
                contentElement = element;
                break;
            }
        }
        
        // 如果没有找到特定的内容容器，尝试提取主要文本
        if (!contentElement) {
            // 移除常见的非正文元素
            $('script, style, nav, footer, .ads, .sidebar, .comment').remove();
            contentElement = $('body');
        }
        
        // 提取并清理内容
        let content = '';
        
        // 处理段落
        contentElement.find('p').each((i, el) => {
            const text = $(el).text().trim();
            if (text) content += `<p>${text}</p>`;
        });
        
        // 处理标题
        contentElement.find('h1, h2, h3, h4, h5, h6').each((i, el) => {
            const tag = el.tagName;
            const text = $(el).text().trim();
            if (text) content += `<${tag}>${text}</${tag}>`;
        });
        
        // 处理列表
        contentElement.find('ul, ol').each((i, el) => {
            const tag = el.tagName;
            let listContent = `<${tag}>`;
            $(el).find('li').each((j, li) => {
                const text = $(li).text().trim();
                if (text) listContent += `<li>${text}</li>`;
            });
            listContent += `</${tag}>`;
            content += listContent;
        });
        
        // 如果提取的内容太少，显示提示
        if (content.length < 100) {
            content = '<p>无法从该网页提取有效的正文内容。可能是因为网页结构特殊或内容被保护。</p>';
        }
        
        // 返回提取的结果
        res.json({
            title,
            content
        });
        
    } catch (error) {
        console.error('提取内容时出错:', error);
        res.status(500).json({ 
            error: '提取内容失败',
            details: error.message
        });
    }
});

// 启动服务器
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`服务器运行在端口 ${PORT}`);
});
    