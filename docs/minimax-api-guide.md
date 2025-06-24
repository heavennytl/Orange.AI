# MiniMax 视频生成 API 官方文档

## 概述

视频生成（Video Generation）接口支持基于用户的文本描述、参考图片，进行视频生成。

## 接口说明

视频生成采用异步方式，整体包含3个API：**创建视频生成任务**、**查询视频生成任务状态**、**文件管理**。

### 使用步骤

1. 使用创建视频生成任务接口，创建视频生成任务，并得到task_id
2. 使用查询视频生成任务状态接口，基于task_id查询视频生成任务状态；当状态为成功时，将获得对应的文件 ID（file_id）
3. 使用文件管理接口（File API）基于步骤2查询接口返回的file_id进行视频生成结果的查看和下载

## 支持模型

| 模型 | 功能描述 |
|------|----------|
| **MiniMax-Hailuo-02** | 新一代视频生成模型，更精准指令遵循，支持1080P超清视频；及10s视频生成 |
| **T2V-01-Director** | 文生视频模型（导演版），支持用户输入文本描述，进行视频生成。支持插入运镜指令，更精准控制视频镜头表现 |
| **I2V-01-Director** | 图生视频模型（导演版），支持用户输入文本描述，及参考图片参考，进行视频生成。支持插入运镜指令，更精准控制视频镜头表现 |
| **I2V-01-live** | 图生视频模型，本模型增强了对于卡通、漫画、手绘风格的表现 |
| **S2V-01** | 主体参考视频生成模型，支持用户上传主体图片，生成视频保持人物主体稳定性遵循 |

### 官方MCP
- **GitHub链接**: https://github.com/MiniMax-AI/MiniMax-MCP

---

## API 接口详情

### 1. 创建视频生成任务API

**接口地址**: `POST https://api.minimaxi.com/v1/video_generation`

#### 请求参数

##### Headers
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| **Authorization** | string | 是 | Bearer {API_KEY}，可在账户管理>接口密钥中查看 |
| **Content-Type** | string | 是 | application/json |

##### Body 参数
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| **model** | string | 是 | 调用的算法模型ID。可选项：MiniMax-Hailuo-02、T2V-01-Director、I2V-01-Director、S2V-01、I2V-01-live、I2V-01、T2V-01 |
| **prompt** | string | 否 | 生成视频的描述（最大支持2000字符） |
| **prompt_optimizer** | boolean | 否 | 默认为True，模型会自动优化传入的prompt以提升生成质量 |
| **duration** | int | 否 | 生成视频时长，单位秒。枚举值：6，10，默认值为6 |
| **resolution** | string | 否 | 生成视频的分辨率，枚举值：768P，1080P，默认值为768P |
| **first_frame_image** | string | 条件必填 | 当model选择为I2V系列时必填。支持Base64编码或公网URL |
| **subject_reference** | array | 条件必填 | 当model选择为S2V-01时可用。目前仅支持单主体参考 |
| **callback_url** | string | 否 | 回调地址 |

#### 运镜控制功能

当参数model选择为**MiniMax-Hailuo-02**、**T2V-01-Director**、**I2V-01-Director**时，支持运镜控制：

##### 支持的运镜方式（15种）
1. **左右移**: `[左移]`、`[右移]`
2. **左右摇**: `[左摇]`、`[右摇]`
3. **推拉**: `[推进]`、`[拉远]`
4. **升降**: `[上升]`、`[下降]`
5. **上下摇**: `[上摇]`、`[下摇]`
6. **变焦**: `[变焦推近]`、`[变焦拉远]`
7. **晃动**: `[晃动]`
8. **跟随**: `[跟随]`
9. **固定**: `[固定]`

##### 运镜使用方式
- **单一运镜**: 例如`[左摇]`
- **组合运镜**: 例如`[左摇,右移]`（同时生效）
- **序列运镜**: 例如`xxx[左摇]，xxx[右移]`（先后生效）

#### 时长与分辨率限制

##### 01系列模型（T2V-01, I2V-01, T2V-01-Director, I2V-01-Director, I2V-01-live, S2V-01）
- **时长**: 默认6s，仅支持6s
- **分辨率**: 720P（不支持设置resolution参数）

##### 02系列模型（MiniMax-Hailuo-02）
- **6s时长**: 默认768P，可选值：768P、1080P
- **10s时长**: 默认768P，仅支持768P

#### 图片要求
传入的图片需要满足以下条件：
- 格式：JPG/JPEG/PNG
- 长宽比：大于2:5、小于5:2
- 短边像素：大于300px
- 体积：不大于20MB

#### 请求示例

##### 文生视频示例
```python
import requests
import json

url = "https://api.minimaxi.com/v1/video_generation"
api_key = "请填写您的api_key"

payload = json.dumps({
    "model": "MiniMax-Hailuo-02", 
    "prompt": "男子拿起一本书[上升]，然后阅读[固定]。",
    "duration": 6,
    "resolution": "1080P"
})
headers = {
    'authorization': f'Bearer {api_key}',
    'Content-Type': 'application/json'
}

response = requests.request("POST", url, headers=headers, data=payload)
print(response.text)
```

##### 图生视频示例
```python
import base64
import requests
import json

url = "https://api.minimaxi.com/v1/video_generation"
api_key = "请填写您的api_key"
your_file_path = "请在此填写图片文件路径"

# base64编码形式输入
with open(your_file_path, "rb") as image_file:
    data = base64.b64encode(image_file.read()).decode('utf-8')

payload = json.dumps({
    "model": "MiniMax-Hailuo-02",
    "prompt": "男孩子跑向镜头前，微笑着眨了眨眼睛。",
    "first_frame_image": f"data:image/jpeg;base64,{data}",
    "duration": 6,
    "resolution": "1080P"
})
headers = {
    'authorization': f'Bearer {api_key}',
    'Content-Type': 'application/json'
}

response = requests.request("POST", url, headers=headers, data=payload)
print(response.text)
```

##### 视频主题参考示例
```python
import requests
import json
import base64

url = "https://api.minimaxi.com/v1/video_generation"
API_KEY = ""  # 在此填写您的API Key
your_file_path = ""  # 在此填写主体参考图片文件路径

with open(your_file_path, "rb") as image_file:
    data = base64.b64encode(image_file.read()).decode('utf-8')

payload = json.dumps({
    "model": "S2V-01", 
    "prompt": "",   # 在此输入prompt，必填
    "subject_reference": [
        {
            "type": "character",
            "image": [
                f"data:image/jpeg;base64,{data}"
            ]
        }
    ]
})
headers = {
    'authorization': f'Bearer {API_KEY}',
    'Content-Type': 'application/json',
}

response = requests.request("POST", url, headers=headers, data=payload)  
print(response.text)
```

##### Callback回调示例
```python
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
import json

app = FastAPI()

@app.post("/get_callback")
async def get_callback(request: Request):
    try:
        json_data = await request.json()
        challenge = json_data.get("challenge")
        if challenge is not None:
            # is a verification request, just return the challenge
            return {"challenge": challenge}
        else:
            # is a callback request, do your own logic here
            # {
            #     "task_id": "115334141465231360",
            #     "status": "Success",
            #     "file_id": "205258526306433",
            #     "base_resp": {
            #         "status_code": 0,
            #         "status_msg": "success"
            #     }
            # }
            return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,  # 必选
        host="0.0.0.0",  # 必选
        port=8000,  # 必选，端口可设置
        # ssl_keyfile='yourname.yourDomainName.com.key',  # 可选，看是否开启ssl
        # ssl_certfile='yourname.yourDomainName.com.key',  # 可选，看是否开启ssl
    )
```

#### 响应参数

| 参数名 | 类型 | 说明 |
|--------|------|------|
| **task_id** | string | 视频生成异步任务的任务id |
| **base_resp** | object | 状态码及其详情 |
| **base_resp.status_code** | integer | 状态码 |
| **base_resp.status_msg** | string | 具体错误详情 |

##### 状态码说明
- **0**: 请求成功
- **1002**: 触发限流，请稍后再试
- **1004**: 账号鉴权失败，请检查 API-Key 是否填写正确
- **1008**: 账号余额不足
- **1026**: 视频描述涉及敏感内容，请调整
- **2013**: 传入参数异常，请检查入参是否按要求填写
- **2049**: 无效的api key，请检查api key

#### 响应示例
```json
{
    "task_id": "106916112212032",
    "base_resp": {
        "status_code": 0,
        "status_msg": "success"
    }
}
```

---

### 2. 查询视频生成任务状态API

**接口地址**: `GET https://api.minimaxi.com/v1/query/video_generation?task_id={task_id}`

#### 请求参数

##### Headers
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| **Authorization** | string | 是 | Bearer {API_KEY} |

##### Query Parameters
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| **task_id** | string | 是 | 需要查询的任务ID。仅能查询当前账号创建的任务 |

#### 请求示例
```python
import requests
import json

api_key = "请填写您的api_key"
task_id = "请填写要查询的task_id"

url = f"https://api.minimaxi.com/v1/query/video_generation?task_id={task_id}"

payload = {}
headers = {
    'authorization': f'Bearer {api_key}',
    'content-type': 'application/json',
}

response = requests.request("GET", url, headers=headers, data=payload)
print(response.text)
```

#### 响应参数

| 参数名 | 类型 | 说明 |
|--------|------|------|
| **task_id** | string | 此次被查询的任务ID |
| **status** | string | 任务状态：Preparing、Queueing、Processing、Success、Fail |
| **file_id** | string | 任务成功后，该字段返回生成视频对应的文件ID |
| **video_width** | int | 任务成功后，该字段将返回生成视频的横边像素数 |
| **video_height** | int | 任务成功后，该字段将返回生成视频的竖边像素数 |
| **base_resp** | object | 状态码及状态详情 |

##### 任务状态说明
- **Preparing**: 准备中
- **Queueing**: 队列中
- **Processing**: 生成中
- **Success**: 成功
- **Fail**: 失败

##### 状态码说明
- **0**: 请求成功
- **1002**: 触发限流，请稍后再试
- **1004**: 账号鉴权失败，请检查 api key是否填写正确
- **1026**: 输入内容涉及敏感内容
- **1027**: 生成视频涉及敏感内容

#### 响应示例
```json
{
    "task_id": "176843862716480",
    "status": "Success",
    "file_id": "176844028768320",
    "video_width": 1920,
    "video_height": 1080,
    "base_resp": {
        "status_code": 0,
        "status_msg": "success"
    }
}
```

---

## 完整使用流程示例

下面是一个视频生成功能的完整使用示例，整个流程分为三步：

1. 调用视频生成接口提交生成任务
2. 轮询视频生成异步任务查询接口，获取任务状态和生成视频的文件ID
3. 调用文件下载接口，通过文件ID下载生成的视频

```python
import os
import time
import requests
import json

api_key = "请在此输入API Key"
prompt = "请在此输入生成视频的提示词文本内容"
model = "MiniMax-Hailuo-02" 
output_file_name = "output.mp4"  # 请在此输入生成视频的保存路径

def invoke_video_generation() -> str:
    print("-----------------提交视频生成任务-----------------")
    url = "https://api.minimaxi.com/v1/video_generation"
    payload = json.dumps({
        "prompt": prompt,
        "model": model,
        "duration": 6,
        "resolution": "1080P"
    })
    headers = {
        'authorization': 'Bearer ' + api_key,
        'content-type': 'application/json',
    }

    response = requests.request("POST", url, headers=headers, data=payload)
    print(response.text)
    task_id = response.json()['task_id']
    print("视频生成任务提交成功，任务ID：" + task_id)
    return task_id

def query_video_generation(task_id: str):
    url = "https://api.minimaxi.com/v1/query/video_generation?task_id=" + task_id
    headers = {
        'authorization': 'Bearer ' + api_key
    }
    response = requests.request("GET", url, headers=headers)
    status = response.json()['status']
    if status == 'Preparing':
        print("...准备中...")
        return "", 'Preparing'
    elif status == 'Queueing':
        print("...队列中...")
        return "", 'Queueing'
    elif status == 'Processing':
        print("...生成中...")
        return "", 'Processing'
    elif status == 'Success':
        return response.json()['file_id'], "Finished"
    elif status == 'Fail':
        return "", "Fail"
    else:
        return "", "Unknown"

def fetch_video_result(file_id: str):
    print("---------------视频生成成功，下载中---------------")
    url = "https://api.minimaxi.com/v1/files/retrieve?file_id=" + file_id
    headers = {
        'authorization': 'Bearer ' + api_key,
    }

    response = requests.request("GET", url, headers=headers)
    print(response.text)

    download_url = response.json()['file']['download_url']
    print("视频下载链接：" + download_url)
    with open(output_file_name, 'wb') as f:
        f.write(requests.get(download_url).content)
    print("已下载在：" + os.getcwd() + '/' + output_file_name)

if __name__ == '__main__':
    task_id = invoke_video_generation()
    print("-----------------已提交视频生成任务-----------------")
    while True:
        time.sleep(10)

        file_id, status = query_video_generation(task_id)
        if file_id != "":
            fetch_video_result(file_id)
            print("---------------生成成功---------------")
            break
        elif status == "Fail" or status == "Unknown":
            print("---------------生成失败---------------")
            break