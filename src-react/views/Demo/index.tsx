import { Suspense, useState, type FC } from 'react'
import { Button, Space, Card, Typography, Tag, Divider } from '@arco-design/web-react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import useQuery from '../../hooks/useQuery'

const { Text } = Typography
const API = 'https://hn.algolia.com/api/v1/search'

type Story = {
    objectID: string
    title: string
    url?: string | null
}

const App = () => {
    const [search, setSearch] = useState<string>('')
    const [activeSearch, setActiveSearch] = useState<string>('react')

    const { data, isLoading, isError } = useQuery<Story[]>({
        queryKey: [activeSearch],
        queryFn: async (signal) => {
            const { data } = await axios.get<{ hits?: unknown }>(API, {
                params: { query: activeSearch },
                signal,
            })
            if (!Array.isArray(data?.hits)) {
                throw new Error('Invalid search response')
            }
            return data.hits.filter(
                (hit): hit is Story =>
                    typeof hit?.objectID === 'string' &&
                    typeof hit.title === 'string' &&
                    (hit.url == null || typeof hit.url === 'string'),
            )
        },
        initialData: [],
    })

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearch(e.target.value)
    }

    const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setActiveSearch(search)
    }
    // https://www.robinwieruch.de/react-hooks-fetch-data/ 教程地址
    return (
        <>
            <form onSubmit={handleSearchSubmit}>
                <input type="text" value={search} onChange={handleSearchChange} />
                <button type="submit">Search</button>
            </form>

            {isError ? (
                <div>Something went wrong...</div>
            ) : isLoading ? (
                <div>Loading...</div>
            ) : (
                <ul>
                    {data.map((item) => (
                        <li key={item.objectID}>
                            <a href={item.url ?? undefined}>{item.title}</a>
                        </li>
                    ))}
                </ul>
            )}
        </>
    )
}

const Demo: FC = () => {
    const navigate = useNavigate()

    return (
        <div style={{ padding: '24px', background: '', minHeight: '100vh' }}>
            <Card
                title="很抱歉,由于APIfox的后端项目已停止提供服务,yike目前无法正常运行"
                extra={<Tag color="red">已停止</Tag>}
                style={{ maxWidth: '600px', margin: '0 auto' }}
            >
                <Space direction="vertical" style={{ width: '100%' }} size="large">
                    <div>
                        <Text type="secondary">我目前正在寻找新的短剧资源,尝试恢复服务</Text>
                        <br />
                        <br />
                        <a
                            href="https://github.com/DanoAndHolidays/yike"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            查看项目介绍
                        </a>
                    </div>

                    <Divider />

                    <div>
                        <Text type="success" bold>
                            ✓ React + TypeScript 配置成功！
                        </Text>
                    </div>

                    <div>
                        <Suspense fallback={<div>Loading...</div>}>
                            <App />
                        </Suspense>
                    </div>

                    <Divider />

                    <div style={{ textAlign: 'center' }}>
                        <Button type="outline" size="large" onClick={() => navigate('/tree-demo')}>
                            查看树形虚拟滚动 Demo (100k 节点)
                        </Button>
                    </div>
                </Space>
            </Card>
        </div>
    )
}

export default Demo
