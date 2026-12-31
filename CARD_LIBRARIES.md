# Card libraries

| Source | Size | File and provenance |
| --- | ---: | --- |
| ZinkLu Encrypto | 757 Simplified Chinese and English pairs | [Pinned list](https://github.com/ZinkLu/decrypto-the-game/blob/9f990f173de3945e5ec232ffc4ac9d3cb20bd26e/server/internal/core/word_providers/words.txt) · [Author’s source and license notes](https://github.com/ZinkLu/decrypto-the-game/blob/9f990f173de3945e5ec232ffc4ac9d3cb20bd26e/README.md) |
| Word Relay original deck | 440 bilingual entries | [First revision](https://github.com/tszyaul6/word-relay/blob/9f9f212/cards.json) |
| Meta Decrypto research benchmark | 680 English entries | [Pinned word list](https://github.com/facebookresearch/decrypto/blob/d79f6c266e50be6ff077cf91be030c1e3828a330/src/env/decrypto_words.txt) · [Paper describing the curated list](https://arxiv.org/abs/2506.20664) · [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) |
| WhoaWhoa Decrypto web adaptation | 1,368 English entries | [Word list](https://github.com/WhoaWhoa/decrypto/blob/master/wordlist.txt) · [Project notes](https://github.com/WhoaWhoa/decrypto) |

The active deck contains **1,513 cards**. It keeps 755 ZinkLu entries, adds 301 from Word Relay’s original deck, and adds 457 from the benchmark. The merge removed 362 overlaps across the two added sources. It compared normalized English and Traditional Chinese labels independently and merged clear equivalents such as **Telephone / Phone**, **Harbor / Port**, and **Pine Tree / Pine**. WhoaWhoa’s list remains a reference because its repository has no published reuse license.

The wording review aligned both languages to the same clueable meaning. Examples include **掉落 / Drop**, **兜帽 / Hood**, **洗衣房 / Laundry room**, **情人節 / Valentine’s Day**, and **水貨 / Parallel imports**. The earlier ZinkLu localization is recorded below.

## Switch the active deck

Replace `cards.json` with 16–2,000 cards. Each entry needs a unique two- or three-character uppercase alphanumeric `id`, an `en` label, and a `zh-Hant` label. The build checks for duplicate labels in each language. Run `npm run build`, copy `index.html` to `docs/index.html`, and commit both the library and the Pages build. Both phones must load the same deck to join a room. Updating the deck starts a fresh room history.

## ZinkLu localization

The Simplified Chinese labels were converted to Traditional Chinese with OpenCC’s Taiwan profile and reviewed for Taiwanese vocabulary and agreement with the English label. The two duplicate concepts `cycle / 自行车` and `tear / 撕裂` were merged into Bicycle and Rip, respectively. The source pair `pheonix / 雉鸡` was rendered as **Pheasant / 雉雞**, following the Chinese meaning.

The table records vocabulary and sense changes beyond ordinary character conversion.

| English | Source Simplified Chinese | Taiwan Traditional Chinese |
| --- | --- | --- |
| Air | 航空 | 空氣 |
| Alps | 阿尔卑斯 | 阿爾卑斯山 |
| Astronaut | 宇航员 | 太空人 |
| Australia | 澳大利亚 | 澳洲 |
| Baby | 宝贝 | 寶寶 |
| Band | 乐队 | 樂團 |
| Bath | 浴缸 | 泡澡 |
| Bell | 钟 | 鈴鐺 |
| Bill | 账单 | 帳單 |
| Bowler | 保龄球 | 保齡球選手 |
| Brush | 刷 | 刷子 |
| Buck | 水桶 | 公鹿 |
| Bug | 臭虫 | 蟲子 |
| Butter | 黄油 | 奶油 |
| Carrot | 胡萝卜 | 紅蘿蔔 |
| Cast | 演员 | 演員陣容 |
| Cheese | 奶酪 | 起司 |
| Chip | 薯片 | 洋芋片 |
| Code | 代码 | 程式碼 |
| Computer | 计算机 | 電腦 |
| Contract | 合同 | 合約 |
| Cow | 牛仔 | 乳牛 |
| Curry | 咖喱 | 咖哩 |
| Disk | 磁盘 | 磁碟 |
| Drill | 钻孔 | 電鑽 |
| Eagle | 鹰 | 老鷹 |
| Engine | 发动机 | 引擎 |
| England | 英国 | 英格蘭 |
| File | 文件 | 檔案 |
| Glacier | 冰川 | 冰河 |
| Goldilocks | 金发女郎 | 金髮姑娘 |
| Gymnast | 体操运动员 | 體操選手 |
| Hamburger | 汉堡包 | 漢堡 |
| Hammer | 锤子 | 槌子 |
| Hood | 兜帽 | 連帽 |
| Ice cream | 冰激凌 | 冰淇淋 |
| Jet | 喷气机 | 噴射機 |
| Kiwi | 猕猴桃 | 奇異果 |
| Laser | 激光 | 雷射 |
| Limousine | 豪车 | 加長禮車 |
| Link | 链接 | 連結 |
| Mammoth | 猛犸 | 長毛象 |
| Medic | 医疗 | 救護員 |
| Meter | 米 | 公尺 |
| Missile | 导弹 | 飛彈 |
| Mohawk | 莫霍克 | 莫霍克髮型 |
| Mountie | 坐骑 | 加拿大騎警 |
| Mug | 杯 | 馬克杯 |
| Nurse | 护士 | 護理師 |
| Orange | 橙 | 柳橙 |
| Pad | 护垫 | 墊子 |
| Paste | 粘贴 | 貼上 |
| Pew | 豌豆 | 教堂長椅 |
| Plastic | 塑料 | 塑膠 |
| Play | 游戏 | 玩耍 |
| Pole | 杆 | 桿子 |
| Potato | 土豆 | 馬鈴薯 |
| Potter | 陶艺 | 陶藝家 |
| Puppet | 傀儡 | 木偶 |
| Rat | 鼠 | 大老鼠 |
| Rice | 大米 | 米 |
| Row | 行 | 一排 |
| Saloon | 沙龙 | 西部酒館 |
| Screen | 屏幕 | 螢幕 |
| Second | 第二个 | 第二 |
| Server | 服务器 | 伺服器 |
| Settle accounts | 算账 | 算帳 |
| Shampoo | 洗发水 | 洗髮精 |
| Shot | 拍摄 | 鏡頭 |
| Slug | 鼻涕虫 | 蛞蝓 |
| Spoon | 勺 | 湯匙 |
| Steam | 蒸汽 | 蒸氣 |
| Step | 台阶 | 階梯 |
| String | 线 | 細繩 |
| Sub | 潜艇 | 潛水艇 |
| Tank | 坦克 | 戰車 |
| Tattoo | 纹身 | 刺青 |
| Toast | 烤面包 | 吐司 |
| Trunk | 后备箱 | 後車廂 |
| Undertaker | 殡仪馆 | 殯葬業者 |
| Van | 面包车 | 廂型車 |
| Web | 网络 | 網路 |
| Wood | 木 | 木頭 |
