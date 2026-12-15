import { useEffect, useState } from 'react'

type UseQueryArgs<T> = {
    queryKey: string[]
    queryFn: (signal: AbortSignal) => Promise<T>
    initialData: T
}

function useQuery<T>({ queryKey, queryFn, initialData }: UseQueryArgs<T>) {
    const [data, setData] = useState<T>(initialData)
    const [isLoading, setIsLoading] = useState<boolean>(false)
    const [isError, setIsError] = useState<boolean>(false)

    useEffect(() => {
        const controller = new AbortController()
        const { signal } = controller

        const fetchData = async () => {
            setIsLoading(true)
            setIsError(false)

            try {
                const result = await queryFn(signal)
                if (!signal.aborted) setData(result)
            } catch {
                if (!signal.aborted) setIsError(true)
            } finally {
                if (!signal.aborted) setIsLoading(false)
            }
        }
        fetchData()

        return () => controller.abort()
    }, [...queryKey])

    return {
        data,
        isLoading,
        isError,
    }
}

export default useQuery
