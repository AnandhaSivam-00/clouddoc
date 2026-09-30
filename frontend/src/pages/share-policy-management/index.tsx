import { useEffect, useState } from 'react'
import { useAppDispatch, useAppSelector } from '../../hooks/redux-hooks'
import { getSharedPolicyFileStats } from '../../features/policy-file-sharing/policyApi'
import { authUser } from '../../features/auth/authSlice'
import { toast } from '../../components/ui/sonner'
import { errorToastStyle } from '../../utils/toastBgColors'
import { Check, CheckCircle, ChevronDown, CircleX, FileHeart, Menu, Radio, Search, Users2, View } from 'lucide-react'
import { Input } from '../../components/ui/input'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../../components/ui/dropdown-menu'
import { cn } from '../../components/ui/utils'
import { Button } from '../../components/ui/button'
import FileDetails from './components/FileDetails'
import { useNavigate } from 'react-router-dom'
import { useIsMobile } from '../../components/ui/use-mobile'
import Pagination from '../../components/ui/pagination'
import CustomLoadingSpinner from '../../components/CustomLoadingSpinner'

const SharedPolicyFiles = () => {

  const [limit, setLimit] = useState(10)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [selectedFileId, setSelectedFileId] = useState("")
  const [showDrawer, setShowDrawer] = useState(false)
  const navigate = useNavigate()
  const isMobile = useIsMobile()

  const dispatch = useAppDispatch()
  const sharedPolicyFilesStats = useAppSelector(state => state.sharePolicy.data.stats)
  const sharedPolicyFileSDetails = useAppSelector(state => state.sharePolicy.data.fileDetails)
  const { statsLoading, detailsLoading } = useAppSelector(state => state.sharePolicy)
  const user = useAppSelector(authUser)
  const orgId = user?.role === 'super-admin' ? '' : user?.orgId


  useEffect(() => {
    if (orgId || user?.role==="super-admin") {
      getStats()
    }
  }, [orgId, page, limit, debouncedSearch])


  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1) // reset to page 1 when searching
    }, 500)

    return () => clearTimeout(handler)
  }, [search])

  const getStats = async () => {
    const res = await dispatch(getSharedPolicyFileStats({ orgId: orgId!, limit, page, ...(debouncedSearch && { fileName: debouncedSearch }) }))

    if (getSharedPolicyFileStats.fulfilled.match(res)) {
      // console.log(sharedPolicyFilesStats)
    }

    if (getSharedPolicyFileStats.rejected.match(res)) {
      toast.error(res.payload, errorToastStyle)
    }
  }

  return (
    <div className="relative group">
      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-cyan-500/10 rounded-3xl blur-xl"></div>
      <div className="relative bg-[#1a1a2e]/60 backdrop-blur-xl rounded-3xl p-6 border border-white/10">
        <div className="flex items-center justify-between mb-6 flex-col sm:flex-row gap-2">
          <h3 className="text-white text-lg">Shared Policy Files</h3>

          <div className="flex gap-1 items-center ">
            <div className="relative col-span-1">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                type="text"
                placeholder="Search By File Name"
                className="w-full pl-11 bg-[#1a1a2e]/60 border-white/10 text-white placeholder:text-gray-500 h-10 rounded-lg"
              />
            </div>
            <div className='col-span-2'>
              <DropdownMenu>
                <DropdownMenuTrigger
                  className="h-8 px-3 bg-[#1a1a2e]/60 border border-white/10 text-white rounded-lg flex items-center gap-2 text-xs sm:text-sm hover:bg-white/5 p-5"
                >
                  limit {limit}
                  <ChevronDown className="w-3.5 h-3.5 opacity-60" />
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="start"
                  className=" bg-[#1a1a2e] border border-white/10 text-white min-w-[80px] max-h-[220px] overflow-y-auto light-scrollbar"
                >
                  {[5, 10, 20].map((value) => (
                    <DropdownMenuItem
                      key={value}
                      onClick={() => {
                        setLimit(value);
                        setPage(1); // reset page
                      }}
                      className={cn(
                        "cursor-pointer text-sm",
                        limit === value && "bg-white/10 text-orange-400"
                      )}
                    >
                      {value}
                      {limit === value && (
                        <Check className="ml-auto w-4 h-4" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
        <div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5">
                  {isMobile && (
                    <th className="text-left py-3 px-4 text-sm text-gray-400"><div className='flex items-center gap-1'>
                      <Menu className='w-4 h-4 text-orange-500' /> Action
                    </div></th>
                  )}
                  <th className="text-left py-3 px-4 text-sm text-gray-400">File Name</th>
                  <th className="text-left py-3 px-4 text-sm text-gray-400"><div className='flex items-center gap-1'>
                    <Users2 className='w-4 h-4 text-orange-500' /> Total
                  </div></th>
                  <th className="text-left py-3 px-4 text-sm text-gray-400"><div className='flex items-center gap-1'>
                    <Radio className='w-4 h-4 text-green-500 animate-pulse' /> Sharing
                  </div></th>
                  <th className="text-left py-3 px-4 text-sm text-gray-400"><div className='flex items-center gap-1'>
                    <CheckCircle className='w-4 h-4 text-blue-500 ' /> Agreed
                  </div></th>
                  <th className="text-left py-3 px-4 text-sm text-gray-400"><div className='flex items-center gap-1'>
                    <CircleX className='w-4 h-4 text-red-500' /> Disagreed
                  </div></th>
                  {!isMobile && (<th className="text-left py-3 px-4 text-sm text-gray-400"><div className='flex items-center gap-1'>
                    <Menu className='w-4 h-4 text-orange-500' /> Action
                  </div></th>)}
                </tr>
              </thead>
              <tbody>
                <CustomLoadingSpinner
                  isTable={true}
                  loading={statsLoading}
                  tableRowLength={6}
                />

                {!statsLoading && sharedPolicyFilesStats.data?.length === 0 && (
                  <tr>
                    <td colSpan={7  } className="py-10">
                      <div className="text-center">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gray-500/20 to-gray-600/20 flex items-center justify-center mx-auto mb-4">
                          <Search className="w-8 h-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-white">
                          No Shared Files Found
                        </h3>
                      </div>
                    </td>
                  </tr>
                )}
                {!statsLoading &&
                  sharedPolicyFilesStats.data?.length > 0 &&
                  sharedPolicyFilesStats.data.map((file, index) => (
                    <tr
                      key={index}
                      className="border-b border-white/5 hover:bg-white/5 transition-colors"
                    >
                      {isMobile && (
                        <td className="py-2 px-4 text-gray-400 text-sm cursor-pointer"
                          onClick={() => {
                            setSelectedFileId(file._id)
                            setShowDrawer(true)
                          }}>
                          <View className='w-5' />
                        </td>
                      )}

                      <td className="py-2 px-4 cursor-pointer" onClick={() => {
                        navigate(`/file-view/${file._id}`, {
                          state: {
                            fileName: file.fileName,
                            documentType: file.fileType,
                            sharedFile: false,
                            policyFile: false
                          },
                        });
                      }}>
                        <Button
                          className="flex items-center gap-3 cursor-pointer bg-transparent text-white hover:bg-transparent"
                        >
                          <FileHeart className="w-4 h-4 text-green-500 animate-pulse" />
                          <span className="text-white text-sm">{file.fileName}</span>
                        </Button>
                      </td>

                      <td className="py-2 px-4 text-gray-400 text-sm">
                        {file.totalCount}
                      </td>
                      <td className="py-2 px-4 text-gray-400 text-sm ">
                        {file.sharedCount}
                      </td>
                      <td className="py-2 px-4 text-gray-400 text-sm ">
                        {file.agreedCount}
                      </td>
                      <td className="py-2 px-4 text-gray-400 text-sm ">
                        {file.disagreedCount}
                      </td>
                      {!isMobile && (
                        <td className="py-2 px-4 text-gray-400 text-sm cursor-pointer"
                          onClick={() => {
                            setSelectedFileId(file._id)
                            setShowDrawer(true)
                          }}>
                          <View className='w-5' />
                        </td>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
           
            <Pagination totalPages={sharedPolicyFilesStats.pagination.totalPages} currentPage={page} onPageChange={setPage} className='m-2'/>
          </div>
        </div>
      </div>
      <FileDetails detailsLoading={detailsLoading} setShowDrawer={setShowDrawer} sharedPolicyFileSDetails={sharedPolicyFileSDetails} showDrawer={showDrawer} orgId={orgId!} selectedfileId={selectedFileId} />

    </div>
  )
}

export default SharedPolicyFiles