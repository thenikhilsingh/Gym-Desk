import { useEffect, useState } from "react";
import {
  Plus,
  Users,
  UserCheck,
  UserX,
  Pencil,
  Trash2,
  Eye,
} from "lucide-react";
import MemberModal from "../../components/admin/MemberModal";
import useAxios from "../../hooks/useAxios";
import useFormatDate from "../../hooks/useFormatDate";
import DeleteMemberModal from "../../components/admin/DeleteMemberModal";
import ViewMemberModal from "../../components/admin/ViewMemberModal";
import TableViewToggle from "../../components/admin/TableViewToggle";
import useTableView from "../../hooks/useTableView";

export default function Members() {
  const api = useAxios();
  const { formatDate } = useFormatDate();
  const [view, setView] = useTableView("members-list-view");
  const [openMemberModal, setOpenMemberModal] = useState(false);
  const [openViewModal, setOpenViewModal] = useState(false);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [stats, setStats] = useState({
    totalActiveMembers: 0,
    totalExpiredMembers: 0,
  });
  const closeModal = () => {
    setOpenMemberModal(false);
  };

  const getMemberStats = async () => {
    try {
      const response = await api.get("/api/members/stats");

      if (response.status === 200) {
        setStats({
          totalActiveMembers: response.data.totalActiveMembers,
          totalExpiredMembers: response.data.totalExpiredMembers,
        });
      }
    } catch (error) {
      console.log(error);
    }
  };

  const [members, setMembers] = useState([]);
  const getMembers = async () => {
    try {
      const response = await api.get("/api/members");
      setMembers(response.data.allMembers);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    getMembers();
    getMemberStats();
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Members</h1>
          <p className="text-gray-500">Manage all gym members.</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <TableViewToggle view={view} onChange={setView} />
          <button
            onClick={() => {
              setIsEdit(false);
              setSelectedMember(null);
              setOpenMemberModal(true);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-black px-5 py-3 text-white hover:bg-gray-800 sm:w-auto"
          >
            <Plus size={18} />
            Add Member
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        <div className="bg-white rounded-xl shadow p-5">
          <Users size={28} className="text-blue-600 mb-3" />
          <h2 className="text-3xl font-bold">{members.length}</h2>
          <p className="text-gray-500">Total Members</p>
        </div>

        <div className="bg-white rounded-xl shadow p-5">
          <UserCheck size={28} className="text-green-600 mb-3" />
          <h2 className="text-3xl font-bold">{stats.totalActiveMembers}</h2>
          <p className="text-gray-500">Active Members</p>
        </div>

        <div className="bg-white rounded-xl shadow p-5">
          <UserX size={28} className="text-red-600 mb-3" />
          <h2 className="text-3xl font-bold">{stats.totalExpiredMembers}</h2>
          <p className="text-gray-500">Expired Members</p>
        </div>
      </div>

      {/* Members Table */}
      {view === "cards" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {members.length ? (
            members.map((member) => (
              <article
                key={member.id}
                className="rounded-xl border border-gray-100 bg-white p-5 shadow"
              >
                <h2 className="text-lg font-semibold">{`${member.first_name} ${member.last_name}`}</h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-500">Phone</dt>
                    <dd className="text-right">{member.phone}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-500">Gender</dt>
                    <dd className="text-right">{member.gender}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-500">Join Date</dt>
                    <dd className="text-right">{formatDate(member.join_date)}</dd>
                  </div>
                </dl>
                <div className="mt-5 flex justify-end gap-3 border-t pt-4">
                  <button
                    aria-label={`Edit ${member.first_name} ${member.last_name}`}
                    onClick={() => {
                      setIsEdit(true);
                      setSelectedMember(member.id);
                      setOpenMemberModal(true);
                    }}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    <Pencil size={18} />
                  </button>
                  <button
                    aria-label={`View ${member.first_name} ${member.last_name}`}
                    onClick={() => {
                      setSelectedMember(member.id);
                      setOpenViewModal(true);
                    }}
                    className="text-gray-600 hover:text-black"
                  >
                    <Eye size={18} />
                  </button>
                  <button
                    aria-label={`Delete ${member.first_name} ${member.last_name}`}
                    onClick={() => {
                      setSelectedMember(member.id);
                      setOpenDeleteModal(true);
                    }}
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </article>
            ))
          ) : (
            <p className="col-span-full rounded-xl bg-white py-8 text-center font-medium text-gray-500">
              No members found
            </p>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr className="text-left">
                  <th className="p-4">Name</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Gender</th>
                  <th className="p-4">Join Date</th>
                  <th className="p-4 text-center">Action</th>
                </tr>
              </thead>

              <tbody>
                {!members.length ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="text-center py-8 text-gray-500 font-medium"
                    >
                      No members found
                    </td>
                  </tr>
                ) : (
                  members.map((member) => {
                    return (
                      <tr key={member.id} className="border-b hover:bg-gray-50">
                        <td className="p-4 font-medium">{`${member.first_name} ${member.last_name}`}</td>
                        <td className="p-4">{member.phone}</td>
                        <td className="p-4">{member.gender}</td>
                        <td className="p-4">{formatDate(member.join_date)}</td>
                        <td className="p-4">
                          <div className="flex justify-center gap-3">
                            <button
                              aria-label={`Edit ${member.first_name} ${member.last_name}`}
                              onClick={() => {
                                setIsEdit(true);
                                setSelectedMember(member.id);
                                setOpenMemberModal(true);
                              }}
                              className="text-blue-600 hover:text-blue-800"
                            >
                              <Pencil size={18} />
                            </button>

                            <button
                              aria-label={`View ${member.first_name} ${member.last_name}`}
                              onClick={() => {
                                setSelectedMember(member.id);
                                setOpenViewModal(true);
                              }}
                              className="text-gray-600 hover:text-black"
                            >
                              <Eye size={18} />
                            </button>

                            <button
                              aria-label={`Delete ${member.first_name} ${member.last_name}`}
                              onClick={() => {
                                setSelectedMember(member.id);
                                setOpenDeleteModal(true);
                              }}
                              className="text-red-600 hover:text-red-800"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <MemberModal
        openMemberModal={openMemberModal}
        closeModal={closeModal}
        isEdit={isEdit}
        selectedMember={selectedMember}
        getMembers={getMembers}
        getMemberStats={getMemberStats}
      />
      <ViewMemberModal
        openViewModal={openViewModal}
        closeModal={() => setOpenViewModal(false)}
        selectedMember={selectedMember}
      />
      <DeleteMemberModal
        openDeleteModal={openDeleteModal}
        closeModal={() => setOpenDeleteModal(false)}
        selectedMember={selectedMember}
        getMembers={getMembers}
        getMemberStats={getMemberStats}
      />
    </div>
  );
}
