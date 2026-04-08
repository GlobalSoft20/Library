import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { AlertCircle, BookOpen, Users, Activity, TrendingUp } from "lucide-react";

interface ActivityLog {
  id: string;
  user_id: string;
  action_type: string;
  table_name: string;
  created_at: string;
  users?: {
    full_name: string;
    role: string;
  };
}

interface DashboardStats {
  totalBooks: number;
  availableBooks: number;
  totalStudents: number;
  activeLoans: number;
  overdueLoans: number;
  totalFines: number;
  totalStaff: number;
}

export default function AdminDashboard() {
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalBooks: 0,
    availableBooks: 0,
    totalStudents: 0,
    activeLoans: 0,
    overdueLoans: 0,
    totalFines: 0,
    totalStaff: 0,
  });
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState("all");
  const [dateRange, setDateRange] = useState("7days");
  const [chartData, setChartData] = useState<any[]>([]);

  useEffect(() => {
    fetchDashboardData();
    fetchActivityLogs();
  }, [filterType, dateRange]);

  const fetchDashboardData = async () => {
    try {
      // Fetch books stats
      const { data: books } = await supabase
        .from("books")
        .select("id, available_copies")
        .eq("is_active", true);

      // Fetch students count
      const { count: studentCount } = await supabase
        .from("students")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true);

      // Fetch staff count
      const { count: staffCount } = await supabase
        .from("staff")
        .select("*", { count: "exact", head: true })
        .eq("is_active", true);

      // Fetch borrowing records
      const { data: borrowingData } = await supabase
        .from("borrowing_records")
        .select("id, due_date, status");

      // Fetch fines
      const { data: finesData } = await supabase
        .from("fines")
        .select("amount");

      const activeLoans = borrowingData?.filter(
        (b) => b.status === "active"
      ).length || 0;

      const overdueLoans =
        borrowingData?.filter(
          (b) => b.status === "overdue" || (b.status === "active" && new Date(b.due_date) < new Date())
        ).length || 0;

      const totalFines = finesData?.reduce((sum, f) => sum + (f.amount || 0), 0) || 0;

      setStats({
        totalBooks: books?.length || 0,
        availableBooks: books?.reduce((sum, b) => sum + b.available_copies, 0) || 0,
        totalStudents: studentCount || 0,
        activeLoans,
        overdueLoans,
        totalFines,
        totalStaff: staffCount || 0,
      });

      // Prepare chart data
      prepareChartData();
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    }
  };

  const fetchActivityLogs = async () => {
    try {
      const getDateFilter = () => {
        const now = new Date();
        switch (dateRange) {
          case "24hours":
            return new Date(now.getTime() - 24 * 60 * 60 * 1000);
          case "7days":
            return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          case "30days":
            return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          default:
            return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        }
      };

      let query = supabase
        .from("activity_logs")
        .select(
          `
          id,
          user_id,
          action_type,
          table_name,
          created_at,
          users (
            full_name,
            role
          )
        `
        )
        .gte("created_at", getDateFilter().toISOString())
        .order("created_at", { ascending: false })
        .limit(100);

      if (filterType !== "all") {
        query = query.eq("action_type", filterType);
      }

      const { data, error } = await query;

      if (error) throw error;
      setActivityLogs(data || []);
    } catch (error) {
      console.error("Error fetching activity logs:", error);
    } finally {
      setLoading(false);
    }
  };

  const prepareChartData = async () => {
    try {
      // Get borrowing trends for the last 7 days
      const data = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = format(date, "yyyy-MM-dd");

        const { count } = await supabase
          .from("borrowing_records")
          .select("*", { count: "exact", head: true })
          .gte("created_at", `${dateStr}T00:00:00`)
          .lt("created_at", `${dateStr}T23:59:59`);

        data.push({
          date: format(date, "MMM dd"),
          borrows: count || 0,
        });
      }
      setChartData(data);
    } catch (error) {
      console.error("Error preparing chart data:", error);
    }
  };

  const getActionTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      book_added: "Book Added",
      book_updated: "Book Updated",
      book_deleted: "Book Deleted",
      borrow_created: "Book Borrowed",
      return_created: "Book Returned",
      student_added: "Student Added",
      student_updated: "Student Updated",
      student_deleted: "Student Deleted",
      staff_added: "Staff Added",
      staff_updated: "Staff Updated",
      staff_deleted: "Staff Deleted",
      user_added: "User Added",
      user_updated: "User Updated",
      user_deleted: "User Deleted",
      school_info_updated: "School Info Updated",
    };
    return labels[type] || type;
  };

  const getActionTypeColor = (type: string) => {
    if (type.includes("deleted")) return "destructive";
    if (type.includes("added")) return "default";
    if (type.includes("updated")) return "secondary";
    return "outline";
  };

  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

  return (
    <div className="space-y-8 p-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-gray-500 mt-2">Monitor all library activities and manage the system</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Books</CardTitle>
            <BookOpen className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalBooks}</div>
            <p className="text-xs text-gray-500">{stats.availableBooks} available</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Loans</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeLoans}</div>
            <p className="text-xs text-red-500">{stats.overdueLoans} overdue</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalStudents + stats.totalStaff}</div>
            <p className="text-xs text-gray-500">
              {stats.totalStudents} students, {stats.totalStaff} staff
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Outstanding Fines</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.totalFines.toFixed(2)}</div>
            <p className="text-xs text-gray-500">Total fines amount</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Daily Borrowing Trend</CardTitle>
            <CardDescription>Last 7 days</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="borrows"
                  stroke="#3b82f6"
                  name="Books Borrowed"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Books Distribution</CardTitle>
            <CardDescription>Available vs Borrowed</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={[
                    { name: "Available", value: stats.availableBooks },
                    { name: "Borrowed", value: stats.totalBooks - stats.availableBooks },
                  ]}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name} ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {COLORS.map((color, index) => (
                    <Cell key={`cell-${index}`} fill={color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Activity Logs */}
      <Card>
        <CardHeader>
          <CardTitle>Activity Logs</CardTitle>
          <CardDescription>All activities performed by librarians and assistants</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Filters */}
            <div className="flex gap-4 flex-wrap">
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Select date range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="24hours">Last 24 Hours</SelectItem>
                  <SelectItem value="7days">Last 7 Days</SelectItem>
                  <SelectItem value="30days">Last 30 Days</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filter by action" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Activities</SelectItem>
                  <SelectItem value="borrow_created">Borrowing</SelectItem>
                  <SelectItem value="return_created">Returns</SelectItem>
                  <SelectItem value="book_added">Books Added</SelectItem>
                  <SelectItem value="book_updated">Books Updated</SelectItem>
                  <SelectItem value="student_added">Students Added</SelectItem>
                  <SelectItem value="staff_added">Staff Added</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Activity Table */}
            {loading ? (
              <div className="text-center py-8">Loading activities...</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Module</TableHead>
                    <TableHead>Date & Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activityLogs.length > 0 ? (
                    activityLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="font-medium">
                          {log.users?.full_name || "Unknown User"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {log.users?.role || "N/A"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getActionTypeColor(log.action_type)}>
                            {getActionTypeLabel(log.action_type)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {log.table_name}
                        </TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {format(new Date(log.created_at), "MMM dd, yyyy HH:mm:ss")}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-gray-500 py-8">
                        No activities found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
