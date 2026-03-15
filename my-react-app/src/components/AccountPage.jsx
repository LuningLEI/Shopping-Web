
import { useContext } from "react";
import { Context } from "./Context";
function AccountPage() {
  const { user, setUser } = useContext(Context);
  return (
    <div className="items-center justify-center">  
      <main className="flex-1 px-8 py-12">
        <h1 className="text-3xl font-semibold mb-8 text-gray-900">Account Info</h1>

        <div className="w-2/3 lg:w-1/2 overflow-x-auto bg-white shadow-sm rounded-lg border-2 border-gray-400">
          <table className="w-full text-sm text-left">
            <tbody>
              <tr className="border-b hover:bg-gray-100 transition">
                <td className="p-4 font-medium text-gray-600 w-1/4">Name</td>
                <td className="p-4 text-gray-900">{user?.name ?? ''}</td>
                <td className="p-4 text-right text-gray-400 text-xl">›</td>
              </tr>
              <tr className="border-b hover:bg-gray-100 transition">
                <td className="p-4 font-medium text-gray-600">Email</td>
                <td className="p-4 text-gray-900">{user?.email ?? ''}</td>
                <td className="p-4 text-right text-gray-400 text-xl">›</td>
              </tr>
              <tr className="border-b hover:bg-gray-100 transition">
                <td className="p-4 font-medium text-gray-600">User ID</td>
                <td className="p-4 text-gray-900">{user?.user_id}</td>
                <td className="p-4 text-right text-gray-400 text-xl">›</td>
              </tr>
            </tbody>
          </table>
        </div>        
      </main>
    </div>
  )
}

export default AccountPage;