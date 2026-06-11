import { useEffect, useMemo, useState } from "react"
import { supabase } from "./supabaseClient"
import "./App.css"

const defaultOpeningHours = {
  monday: [
    { open: "", close: "" },
    { open: "", close: "" }
  ],
  tuesday: [
    { open: "", close: "" },
    { open: "", close: "" }
  ],
  wednesday: [
    { open: "", close: "" },
    { open: "", close: "" }
  ],
  thursday: [
    { open: "", close: "" },
    { open: "", close: "" }
  ],
  friday: [
    { open: "", close: "" },
    { open: "", close: "" }
  ],
  saturday: [
    { open: "", close: "" },
    { open: "", close: "" }
  ],
  sunday: [
    { open: "", close: "" },
    { open: "", close: "" }
  ]
}

function App() {
  const [page, setPage] = useState("home")

  const [profile, setProfile] = useState(null)
  const [nameInput, setNameInput] = useState("")

  const [restaurants, setRestaurants] = useState([])
  const [dailyPicks, setDailyPicks] = useState([])
  const [categories, setCategories] = useState([])
  const [tags, setTags] = useState([])

  const [selectedRestaurant, setSelectedRestaurant] = useState(null)
  const [selectedRestaurantId, setSelectedRestaurantId] = useState(null)
  const [detailRestaurant, setDetailRestaurant] = useState(null)
  const [menuItems, setMenuItems] = useState([])

  const [selectedMenuItem, setSelectedMenuItem] = useState(null)

  const [filterCategory, setFilterCategory] = useState("all")
  const [filterVisitStatus, setFilterVisitStatus] = useState("all")
  const [filterPoolStatus, setFilterPoolStatus] = useState("all")
  const [randomPool, setRandomPool] = useState("all")

  const [restaurantName, setRestaurantName] = useState("")
  const [address, setAddress] = useState("")
  const [suburb, setSuburb] = useState("")
  const [state, setState] = useState("")
  const [category, setCategory] = useState("")
  const [subCategory, setSubCategory] = useState("")
  const [selectedTags, setSelectedTags] = useState([])
  const [openTime, setOpenTime] = useState("")
  const [closeTime, setCloseTime] = useState("")
  const [openingHours, setOpeningHours] = useState(defaultOpeningHours)
  const [hasVisited, setHasVisited] = useState(false)
  const [newTagName, setNewTagName] = useState("")
  const [editingTagId, setEditingTagId] = useState(null)
  const [editingTagName, setEditingTagName] = useState("")

  const [newCategoryName, setNewCategoryName] = useState("")
  const [newCategoryParent, setNewCategoryParent] = useState("")
  const [editingCategoryId, setEditingCategoryId] = useState(null)
  const [editingCategoryName, setEditingCategoryName] = useState("")
  const [editingCategoryParent, setEditingCategoryParent] = useState("")

  const [detailForm, setDetailForm] = useState({
    name: "",
    address: "",
    category: "",
    sub_category: "",
    open_time: "",
    close_time: "",
    last_visited_at: "",
    include_in_random: true
  })
  const [detailTags, setDetailTags] = useState([])

  const [menuFormType, setMenuFormType] = useState("recommend")
  const [menuName, setMenuName] = useState("")
  const [menuPrice, setMenuPrice] = useState("")
  const [menuScore, setMenuScore] = useState("")
  const [menuNote, setMenuNote] = useState("")

  useEffect(() => {
    loadLocalProfile()
    loadSettings()
    loadRestaurants()
    loadDailyPicks()
  }, [])

  const mainCategories = useMemo(() => {
    return categories.filter((item) => !item.parent_name)
  }, [categories])

  const filteredRestaurants = useMemo(() => {
    return restaurants.filter((restaurant) => {
      if (filterCategory !== "all" && restaurant.category !== filterCategory) {
        return false
      }

      if (filterVisitStatus === "visited" && !restaurant.last_visited_at) {
        return false
      }

      if (filterVisitStatus === "unvisited" && restaurant.last_visited_at) {
        return false
      }

      if (filterPoolStatus === "included" && restaurant.include_in_random === false) {
        return false
      }

      if (filterPoolStatus === "excluded" && restaurant.include_in_random !== false) {
        return false
      }

      return true
    })
  }, [restaurants, filterCategory, filterVisitStatus, filterPoolStatus])

  function loadLocalProfile() {
    const savedProfile = localStorage.getItem("pick-a-bite-profile")

    if (savedProfile) {
      setProfile(JSON.parse(savedProfile))
    }
  }

  async function saveProfile() {
    const cleanName = nameInput.trim()

    if (!cleanName) {
      alert("Please enter your name.")
      return
    }

    const { data, error } = await supabase
      .from("profiles")
      .insert({
        name: cleanName,
        avatar_url: null
      })
      .select()
      .single()

    if (error) {
      console.error(error)
      alert("Failed to save profile.")
      return
    }

    localStorage.setItem("pick-a-bite-profile", JSON.stringify(data))
    setProfile(data)
    setNameInput("")
  }

  async function loadSettings() {
    const { data: categoryData, error: categoryError } = await supabase
      .from("app_categories")
      .select("*")
      .order("created_at", { ascending: true })

    if (categoryError) {
      console.error(categoryError)
      alert("Failed to load categories.")
      return
    }

    const { data: tagData, error: tagError } = await supabase
      .from("app_tags")
      .select("*")
      .order("created_at", { ascending: true })

    if (tagError) {
      console.error(tagError)
      alert("Failed to load tags.")
      return
    }

    setCategories(categoryData || [])
    setTags(tagData || [])

    const firstMainCategory = (categoryData || []).find((item) => !item.parent_name)

    if (!category && firstMainCategory) {
      setCategory(firstMainCategory.name)
    }
  }

  async function loadRestaurants() {
    const { data, error } = await supabase
      .from("restaurants")
      .select("*")
      .order("created_at", { ascending: false })

    if (error) {
      console.error(error)
      alert("Failed to load restaurants.")
      return
    }

    setRestaurants(data || [])
  }

  async function loadDailyPicks() {
    const today = getTodayDateString()

    const { data, error } = await supabase
      .from("daily_picks")
      .select(`
        id,
        pick_date,
        created_at,
        profiles (
          id,
          name,
          avatar_url
        ),
        restaurants (
          id,
          name,
          category,
          sub_category
        )
      `)
      .eq("pick_date", today)
      .order("created_at", { ascending: false })

    if (error) {
      console.error(error)
      alert("Failed to load today's picks.")
      return
    }

    setDailyPicks(data || [])
  }

  async function addRestaurant() {
    if (!profile) {
      alert("Please enter your name first.")
      return
    }

    const cleanName = restaurantName.trim()
    const cleanSuburb = suburb.trim()
    const cleanState = state.trim()

    if (!cleanName) {
      alert("Please enter restaurant name.")
      return
    }

    if (!cleanSuburb) {
      alert("Please enter suburb.")
      return
    }

    if (!cleanState) {
      alert("Please enter state.")
      return
    }

    if (!category) {
      alert("Please select a category.")
      return
    }

    const finalSubCategory = category === "白人饭" ? subCategory : ""

    const { error } = await supabase.from("restaurants").insert({
      name: cleanName,
      address: address.trim(),
      suburb: cleanSuburb,
      state: cleanState,
      category,
      sub_category: finalSubCategory,
      tags: selectedTags,
      open_time: null,
      close_time: null,
      opening_hours: openingHours,
      include_in_random: true,
      has_visited: hasVisited,
      last_visited_at: null,
      created_by: profile.id
    })

    if (error) {
      console.error(error)
      alert("Failed to add restaurant.")
      return
    }

    setRestaurantName("")
    setSuburb("")
    setState("")
    setSubCategory("")
    setSelectedTags([])
    setOpenTime("")
    setCloseTime("")
    setOpeningHours(defaultOpeningHours)
    setHasVisited(false)

    await loadRestaurants()
    setPage("home")
  }

  async function pickRestaurant(restaurant) {
    if (!profile) {
      alert("Please enter your name first.")
      return
    }

    const today = getTodayDateString()

    const { error } = await supabase
      .from("daily_picks")
      .upsert(
        {
          pick_date: today,
          user_id: profile.id,
          restaurant_id: restaurant.id
        },
        {
          onConflict: "pick_date,user_id"
        }
      )

    if (error) {
      console.error(error)
      alert("Failed to pick restaurant.")
      return
    }

    await loadDailyPicks()
  }

  function chooseRandomRestaurant() {
    const filteredByPool = restaurants.filter((restaurant) => {
      if (restaurant.include_in_random === false) {
        return false
      }

      if (randomPool === "visited") {
        return Boolean(restaurant.last_visited_at)
      }

      if (randomPool === "unvisited") {
        return !restaurant.last_visited_at
      }

      return true
    })

    const openRestaurants = filteredByPool.filter((restaurant) => {
      return isRestaurantOpen(restaurant)
    })

    if (openRestaurants.length === 0) {
      alert("No restaurants are available in this pool right now.")
      return
    }

    const randomIndex = Math.floor(Math.random() * openRestaurants.length)
    setSelectedRestaurant(openRestaurants[randomIndex])
  }

  function isRestaurantOpen(restaurant) {
    const todayKey = getTodayKey()
    const todayHours = restaurant.opening_hours?.[todayKey]

    if (!Array.isArray(todayHours)) {
      return true
    }

    const validPeriods = todayHours.filter((period) => {
      return period.open && period.close
    })

    if (validPeriods.length === 0) {
      return true
    }

    const now = new Date()
    const currentMinutes = now.getHours() * 60 + now.getMinutes()

    return validPeriods.some((period) => {
      const openMinutes = timeToMinutes(period.open)
      const closeMinutes = timeToMinutes(period.close)

      if (openMinutes === null || closeMinutes === null) {
        return false
      }

      if (openMinutes < closeMinutes) {
        return currentMinutes >= openMinutes && currentMinutes <= closeMinutes
      }

      if (openMinutes > closeMinutes) {
        return currentMinutes >= openMinutes || currentMinutes <= closeMinutes
      }

      return false
    })
  }
  function timeToMinutes(timeString) {
  if (!timeString) {
    return null
  }

  const parts = timeString.split(":")
  const hour = Number(parts[0])
  const minute = Number(parts[1])

  if (Number.isNaN(hour) || Number.isNaN(minute)) {
    return null
  }

  return hour * 60 + minute
}

function getTodayKey() {
  const dayIndex = new Date().getDay()

  const dayKeys = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday"
  ]

  return dayKeys[dayIndex]
}

function getTodayOpeningHoursText(restaurant) {
  const todayKey = getTodayKey()
  const todayHours = restaurant.opening_hours?.[todayKey]

  if (!Array.isArray(todayHours)) {
    return "Today: Not set"
  }

  const validPeriods = todayHours.filter((period) => {
    return period.open && period.close
  })

  if (validPeriods.length === 0) {
    return "Today: Not set"
  }

  const text = validPeriods
    .map((period) => `${period.open} - ${period.close}`)
    .join(" / ")

  return `Today: ${text}`
}
  

  function getTodayDateString() {
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, "0")
    const day = String(today.getDate()).padStart(2, "0")

    return `${year}-${month}-${day}`
  }

  function getChildren(parentName) {
    return categories.filter((item) => item.parent_name === parentName)
  }

  function getShortAddress(address) {
  if (!address) {
    return "No address"
  }

  const parts = address
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)

  if (parts.length >= 2) {
    return `${parts[parts.length - 2]}, ${parts[parts.length - 1]}`
  }

  return address
}



  function updateOpeningHours(dayKey, periodIndex, field, value) {
    setOpeningHours((currentHours) => {
      return {
        ...currentHours,
        [dayKey]: currentHours[dayKey].map((period, index) => {
          if (index !== periodIndex) {
            return period
          }

          return {
            ...period,
            [field]: value
          }
        })
      }
    })
  }



  function toggleTag(tag) {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((item) => item !== tag))
    } else {
      setSelectedTags([...selectedTags, tag])
    }
  }

  async function addTag() {
  const cleanName = newTagName.trim()

  if (!cleanName) {
    alert("Please enter a tag name.")
    return
  }

  const { error } = await supabase.from("app_tags").insert({
    name: cleanName
  })

  if (error) {
    console.error(error)
    alert("Failed to add tag. It may already exist.")
    return
  }

  setNewTagName("")
  await loadSettings()
}

async function quickAddTag() {
  const tagName = window.prompt("New tag name")

  if (!tagName) {
    return
  }

  const cleanName = tagName.trim()

  if (!cleanName) {
    return
  }

  const { error } = await supabase.from("app_tags").insert({
    name: cleanName
  })

  if (error) {
    console.error(error)
    alert("Failed to add tag. It may already exist.")
    return
  }

  await loadSettings()
}

function startEditTag(tag) {
  setEditingTagId(tag.id)
  setEditingTagName(tag.name)
}

async function saveTagEdit() {
  const cleanName = editingTagName.trim()

  if (!cleanName) {
    alert("Tag name cannot be empty.")
    return
  }

  const { error } = await supabase
    .from("app_tags")
    .update({
      name: cleanName
    })
    .eq("id", editingTagId)

  if (error) {
    console.error(error)
    alert("Failed to update tag.")
    return
  }

  setEditingTagId(null)
  setEditingTagName("")
  await loadSettings()
}

async function addCategory() {
  const cleanName = newCategoryName.trim()

  if (!cleanName) {
    alert("Please enter a category name.")
    return
  }

  const { error } = await supabase.from("app_categories").insert({
    name: cleanName,
    parent_name: newCategoryParent || null
  })

  if (error) {
    console.error(error)
    alert("Failed to add category. It may already exist.")
    return
  }

  setNewCategoryName("")
  setNewCategoryParent("")
  await loadSettings()
}

function startEditCategory(categoryItem) {
  setEditingCategoryId(categoryItem.id)
  setEditingCategoryName(categoryItem.name)
  setEditingCategoryParent(categoryItem.parent_name || "")
}

async function saveCategoryEdit() {
  const cleanName = editingCategoryName.trim()

  if (!cleanName) {
    alert("Category name cannot be empty.")
    return
  }

  const { error } = await supabase
    .from("app_categories")
    .update({
      name: cleanName,
      parent_name: editingCategoryParent || null
    })
    .eq("id", editingCategoryId)

  if (error) {
    console.error(error)
    alert("Failed to update category.")
    return
  }

  setEditingCategoryId(null)
  setEditingCategoryName("")
  setEditingCategoryParent("")
  await loadSettings()
}

  function toggleDetailTag(tag) {
    if (detailTags.includes(tag)) {
      setDetailTags(detailTags.filter((item) => item !== tag))
    } else {
      setDetailTags([...detailTags, tag])
    }
  }

  async function openRestaurantDetail(restaurantId) {
    setSelectedRestaurantId(restaurantId)

    const { data, error } = await supabase
      .from("restaurants")
      .select("*")
      .eq("id", restaurantId)
      .single()

    if (error) {
      console.error(error)
      alert("Failed to load restaurant.")
      return
    }

    setDetailRestaurant(data)
    setDetailTags(data.tags || [])
    setDetailForm({
      name: data.name || "",
      address: data.address || "",
      category: data.category || "",
      sub_category: data.sub_category || "",
      open_time: data.open_time || "",
      close_time: data.close_time || "",
      last_visited_at: data.last_visited_at || "",
      include_in_random: data.include_in_random !== false
    })

    await loadMenuItems(restaurantId)

    setSelectedMenuItem(null)
    setPage("detail")
  }

  async function loadMenuItems(restaurantId) {
    const { data, error } = await supabase
      .from("menu_items")
      .select(`
        id,
        item_type,
        name,
        price,
        score,
        note,
        created_at,
        profiles (
          id,
          name
        )
      `)
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false })

    if (error) {
      console.error(error)
      alert("Failed to load menu items.")
      return
    }

    setMenuItems(data || [])
  }

  async function updateRestaurant() {
    if (!selectedRestaurantId) {
      return
    }

    const cleanName = detailForm.name.trim()

    if (!cleanName) {
      alert("Restaurant name cannot be empty.")
      return
    }

    const finalSubCategory =
      detailForm.category === "白人饭" ? detailForm.sub_category : ""

    const { error } = await supabase
      .from("restaurants")
      .update({
        name: cleanName,
        address: detailForm.address.trim(),
        category: detailForm.category,
        sub_category: finalSubCategory,
        tags: detailTags,
        open_time: detailForm.open_time || null,
        close_time: detailForm.close_time || null,
        last_visited_at: detailForm.last_visited_at || null,
        include_in_random: detailForm.include_in_random
      })
      .eq("id", selectedRestaurantId)

    if (error) {
      console.error(error)
      alert("Failed to update restaurant.")
      return
    }

    await loadRestaurants()
    await openRestaurantDetail(selectedRestaurantId)
    alert("Saved.")
  }

  async function addMenuItem() {
    if (!profile) {
      alert("Please enter your name first.")
      return
    }

    if (!selectedRestaurantId) {
      return
    }

    const cleanName = menuName.trim()

    if (!cleanName) {
      alert("Please enter item name.")
      return
    }

    const { error } = await supabase.from("menu_items").insert({
      restaurant_id: selectedRestaurantId,
      user_id: profile.id,
      item_type: menuFormType,
      name: cleanName,
      price: menuPrice ? Number(menuPrice) : null,
      score: menuScore ? Number(menuScore) : null,
      note: menuNote.trim()
    })

    if (error) {
      console.error(error)
      alert("Failed to add item.")
      return
    }

    setMenuName("")
    setMenuPrice("")
    setMenuScore("")
    setMenuNote("")

    await loadMenuItems(selectedRestaurantId)
  }

  async function deleteRestaurant() {
    if (!detailRestaurant) {
      return
    }

    const confirmed = window.confirm(
      "确定要删除这家餐厅吗？这个操作不能撤回。"
    )

    if (!confirmed) {
      return
    }

    const { error } = await supabase
      .from("restaurants")
      .delete()
      .eq("id", detailRestaurant.id)

    if (error) {
      console.error(error)
      alert("Failed to delete restaurant.")
      return
    }

    await loadRestaurants()
    setDetailRestaurant(null)
    setSelectedRestaurantId(null)
    setPage("home")
  }

  function renderProfile() {
    if (!profile) {
      return null
    }

    return (
      <div className="profile-pill">
        <div className="avatar">{profile.name.slice(0, 1).toUpperCase()}</div>
        <div>
          <p className="small-label">Current user</p>
          <p className="profile-name">{profile.name}</p>
        </div>
      </div>
    )
  }

   function renderHero() {
  return (
    <section className="hero">
      <div>
        <p className="eyebrow">friends · food · picks</p>
        <h1>Pick a Bite</h1>
        <p className="subtitle">朋友们今天想吃什么？</p>
      </div>

      <div className="hero-actions">
        <button
          className="settings-icon-button"
          onClick={() => setPage("settings")}
          type="button"
        >
          Settings
        </button>

        {renderProfile()}
      </div>
    </section>
  )
}

  function renderNameSetup() {
    if (profile) {
      return null
    }

    return (
      <section className="card">
        <h2>Set your name</h2>
        <p className="muted">先输入你的名字。之后你的 Pick 和内容都会显示这个名字。</p>

        <div className="row">
          <input
            value={nameInput}
            onChange={(event) => setNameInput(event.target.value)}
          />
          <button onClick={saveProfile}>Save</button>
        </div>
      </section>
    )
  }

  function renderHome() {
    return (
      <>
        {renderNameSetup()}

        <section className="card">
          <div className="section-header">
            <div>
              <h2>Today&apos;s Picks</h2>
              <p className="muted">朋友们今天想吃的餐厅会显示在这里。</p>
            </div>
            <button className="secondary-button" onClick={loadDailyPicks}>
              Refresh
            </button>
          </div>

          {dailyPicks.length === 0 ? (
            <p className="empty">今天还没有人 Pick。</p>
          ) : (
            <div className="pick-list">
              {dailyPicks.map((pick) => (
                <div className="pick-item" key={pick.id}>
                  <div className="avatar">
                    {pick.profiles?.name?.slice(0, 1).toUpperCase() || "?"}
                  </div>
                  <div className="pick-text">
                    <strong>{pick.profiles?.name || "Unknown"}</strong>
                    <span>{pick.restaurants?.name || "Unknown restaurant"}</span>
                  </div>
                  <span className="pick-badge">Pick!</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <div className="section-header">
            <div>
              <h2>Pick for me</h2>
              <p className="muted">可以选择从全部、去过、或未去过的餐厅里随机。</p>
            </div>
            <button onClick={chooseRandomRestaurant}>Pick for me</button>
          </div>

          <div className="pool-tabs">
            <button
              className={randomPool === "all" ? "pool-tab active" : "pool-tab"}
              onClick={() => setRandomPool("all")}
              type="button"
            >
              全部餐厅
            </button>

            <button
              className={randomPool === "visited" ? "pool-tab active" : "pool-tab"}
              onClick={() => setRandomPool("visited")}
              type="button"
            >
              去过的餐厅
            </button>

            <button
              className={
                randomPool === "unvisited" ? "pool-tab active" : "pool-tab"
              }
              onClick={() => setRandomPool("unvisited")}
              type="button"
            >
              未去过的餐厅
            </button>
          </div>

          {selectedRestaurant ? (
            <div
              className={
                selectedRestaurant.has_visited || selectedRestaurant.last_visited_at
                  ? "selected-result selected-result-visited"
                  : "selected-result selected-result-unvisited"
              }
            >
              <p className="small-label">Today&apos;s recommendation</p>
              <h3>{selectedRestaurant.name}</h3>
              <p>{selectedRestaurant.address || "No address"}</p>
              <p>
                {selectedRestaurant.category}
                {selectedRestaurant.sub_category
                  ? ` · ${selectedRestaurant.sub_category}`
                  : ""}
              </p>
              <p>
                {selectedRestaurant.has_visited || selectedRestaurant.last_visited_at
                  ? `上次吃：${selectedRestaurant.last_visited_at || "Not set"}`
                  : "未去过 / 想去"}
              </p>
              <p>
                Hours: {selectedRestaurant.open_time || "Not set"} -{" "}
                {selectedRestaurant.close_time || "Not set"}
              </p>
            </div>
          ) : null}
        </section>

        <section className="card">
          <div className="section-header">
            <div>
              <h2>Restaurants</h2>
              <p className="muted">筛选餐厅，或者点进餐厅卡片查看详情。</p>
            </div>

            <div className="button-row">
              <button onClick={() => setPage("add")}>+ Add restaurant</button>
          </div>

          </div>

          <div className="filter-grid">
            <label>
              Category *
              <select
                value={filterCategory}
                onChange={(event) => setFilterCategory(event.target.value)}
              >
                <option value="all">全部</option>
                {mainCategories.map((item) => (
                  <option key={item.id} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              去过状态
              <select
                value={filterVisitStatus}
                onChange={(event) => setFilterVisitStatus(event.target.value)}
              >
                <option value="all">全部</option>
                <option value="visited">去过</option>
                <option value="unvisited">未去过</option>
              </select>
            </label>

            <label>
              选择池
              <select
                value={filterPoolStatus}
                onChange={(event) => setFilterPoolStatus(event.target.value)}
              >
                <option value="all">全部</option>
                <option value="included">加入选择池</option>
                <option value="excluded">不加入选择池</option>
              </select>
            </label>
          </div>

          {filteredRestaurants.length === 0 ? (
            <p className="empty">没有符合条件的餐厅。</p>
          ) : (
            <div className="restaurant-list">
              {filteredRestaurants.map((restaurant) => (
                <article
  className={
    restaurant.include_in_random === false
      ? "restaurant-card excluded-card"
      : restaurant.last_visited_at
        ? "restaurant-card visited-card"
        : "restaurant-card unvisited-card"
  }
  key={restaurant.id}
>
  <button
    className="restaurant-main"
    onClick={() => openRestaurantDetail(restaurant.id)}
    type="button"
  >
    <h3>{restaurant.name}</h3>

    <p className="restaurant-cuisine">
      {restaurant.category}
      {restaurant.sub_category ? ` · ${restaurant.sub_category}` : ""}
    </p>

    <p className="restaurant-location">
      {[restaurant.suburb, restaurant.state].filter(Boolean).join(", ") ||
        "No location"}
    </p>

    <p className="restaurant-hours-today">
      {getTodayOpeningHoursText(restaurant)}
    </p>
  </button>

  <button
    className="pick-restaurant-button"
    onClick={() => pickRestaurant(restaurant)}
    type="button"
  >
    今天想吃
  </button>
</article>
              ))}
            </div>
          )}
        </section>
      </>
    )
  }

  function renderAddPage() {
    return (
      <>
        <section className="card">
          <button className="secondary-button" onClick={() => setPage("home")}>
            Back
          </button>

          <h2 className="detail-title">Add restaurant</h2>
          <p className="muted">这里只添加基础信息。上次吃的时间在餐厅详情页设置。</p>
        </section>

        <section className="card">
          <div className="form-grid">
            <label>
              Restaurant name *
              <input
                value={restaurantName}
                onChange={(event) => setRestaurantName(event.target.value)}
              />
            </label>

            <label>   
              Address
              <input
                value={address}
                onChange={(event) => setAddress(event.target.value)}
              />
            </label>

            <label>
              Suburb *
              <input
                value={suburb}
                onChange={(event) => setSuburb(event.target.value)}
              />
            </label>

            <label> 
              State *
              <input
                value={state}
                onChange={(event) => setState(event.target.value)}
              />
            </label>

            <label>
              Category *
              <select
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value)
                  setSubCategory("")
                }}
              >
                {mainCategories.map((item) => (
                  <option key={item.id} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            {category === "白人饭" ? (
              <label>
                白人饭子分类
                <select
                  value={subCategory}
                  onChange={(event) => setSubCategory(event.target.value)}
                >
                  <option value="">请选择</option>
                  {getChildren("白人饭").map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            
          </div>


          <div className="visited-checkbox-section">
            <label className="checkbox-line">
              <input
                type="checkbox"
                checked={hasVisited}
                onChange={(event) => setHasVisited(event.target.checked)}
              />
              去过
            </label>
          </div>

          <div className="weekly-hours-section">
  <p className="field-title">Opening hours</p>

  {Object.entries(openingHours).map(([dayKey, periods]) => (
    <div className="day-hours-row" key={dayKey}>
      <div className="day-name">
        {dayKey.charAt(0).toUpperCase() + dayKey.slice(1)}
      </div>

      <div className="period-inputs">
        <div className="period-group">
          <span>Period 1</span>
          <input
            type="time"
            value={periods[0].open}
            onChange={(event) =>
              updateOpeningHours(dayKey, 0, "open", event.target.value)
            }
          />
          <input
            type="time"
            value={periods[0].close}
            onChange={(event) =>
              updateOpeningHours(dayKey, 0, "close", event.target.value)
            }
          />
        </div>

        <div className="period-group">
          <span>Period 2</span>
          <input
            type="time"
            value={periods[1].open}
            onChange={(event) =>
              updateOpeningHours(dayKey, 1, "open", event.target.value)
            }
          />
          <input
            type="time"
            value={periods[1].close}
            onChange={(event) =>
              updateOpeningHours(dayKey, 1, "close", event.target.value)
            }
          />
        </div>
      </div>
    </div>
  ))}
</div>

          <div className="tag-section">
            <p className="field-title">Tags</p>

          <div className="tag-list">
            {tags.map((tag) => (
              <button
                key={tag.id}
                className={selectedTags.includes(tag.name) ? "tag active" : "tag"}
                onClick={() => toggleTag(tag.name)}
                type="button"
              >
                {tag.name}
              </button>
            ))}

            <button
              className="tag tag-add-inline-button"
              onClick={quickAddTag}
              type="button"
            >
              +
            </button>
          </div>
          </div>

          <div
  style={{
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "14px",
    marginTop: "32px",
    width: "100%"
  }}
>
  <button
    className="secondary-button"
    onClick={() => setPage("home")}
    type="button"
    style={{
      width: "100%",
      height: "58px",
      borderRadius: "18px"
    }}
  >
    Cancel
  </button>

  <button
    onClick={addRestaurant}
    type="button"
    style={{
      width: "100%",
      height: "58px",
      borderRadius: "18px"
    }}
  >
    Add restaurant
  </button>
</div>
        </section>
      </>
    )
  }

  function renderDetailPage() {
    if (!detailRestaurant) {
      return (
        <section className="card">
          <button className="secondary-button" onClick={() => setPage("home")}>
            Back
          </button>
          <p className="empty">Loading...</p>
        </section>
      )
    }

    const recommendItems = menuItems.filter((item) => item.item_type === "recommend")
    const warningItems = menuItems.filter((item) => item.item_type === "warning")

    return (
      <>
        <section className="card">
          <button className="secondary-button" onClick={() => setPage("home")}>
            Back
          </button>

          <h2 className="detail-title">{detailRestaurant.name}</h2>
          <p className="muted">餐厅资料、推荐、踩雷和选择池设置。</p>

          <button className="danger-button" onClick={deleteRestaurant}>
            删除这家
          </button>
        </section>

        
        

        <section className="card">
          <h2>推荐 & 踩雷</h2>
          <p className="muted">推荐用绿色卡片，踩雷用浅灰色卡片。</p>

          <div className="menu-form">
            <div className="pool-tabs">
              <button
                className={menuFormType === "recommend" ? "pool-tab active" : "pool-tab"}
                onClick={() => setMenuFormType("recommend")}
                type="button"
              >
                + 加一口好吃的
              </button>

              <button
                className={menuFormType === "warning" ? "pool-tab active" : "pool-tab"}
                onClick={() => setMenuFormType("warning")}
                type="button"
              >
                + 避雷一下
              </button>
            </div>

            <div className="form-grid">
              <label>
                菜品
                <input
                  value={menuName}
                  onChange={(event) => setMenuName(event.target.value)}
                />
              </label>

              <label>
                价格
                <input
                  type="number"
                  value={menuPrice}
                  onChange={(event) => setMenuPrice(event.target.value)}
                />
              </label>

              <label>
                分数
                <input
                  type="number"
                  value={menuScore}
                  onChange={(event) => setMenuScore(event.target.value)}
                />
              </label>

              <label>
                备注
                <input
                  value={menuNote}
                  onChange={(event) => setMenuNote(event.target.value)}
                />
              </label>
            </div>

            <button className="full-button" onClick={addMenuItem}>
              Save item
            </button>
          </div>
        </section>

        <section className="card">
          <h2>推荐</h2>

          {recommendItems.length === 0 ? (
            <p className="empty">还没有推荐。</p>
          ) : (
            <div className="menu-list">
              {recommendItems.map((item) => (
                <button
                  className="menu-card recommend-card"
                  key={item.id}
                  onClick={() => setSelectedMenuItem(item)}
                  type="button"
                >
                  <strong>{item.name}</strong>
                  <span>{item.score ? `${item.score}/10` : "No score"}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <h2>踩雷</h2>

          {warningItems.length === 0 ? (
            <p className="empty">还没有踩雷。</p>
          ) : (
            <div className="menu-list">
              {warningItems.map((item) => (
                <button
                  className="menu-card warning-card"
                  key={item.id}
                  onClick={() => setSelectedMenuItem(item)}
                  type="button"
                >
                  <strong>{item.name}</strong>
                  <span>{item.score ? `${item.score}/10` : "No score"}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        {selectedMenuItem ? (
          <section className="card">
            <div className="section-header">
              <div>
                <h2>{selectedMenuItem.name}</h2>
                <p className="muted">
                  {selectedMenuItem.item_type === "recommend" ? "推荐" : "踩雷"}
                </p>
              </div>

              <button
                className="secondary-button"
                onClick={() => setSelectedMenuItem(null)}
              >
                Close
              </button>
            </div>

            <div className="detail-info">
              <p>
                <strong>分数：</strong>
                {selectedMenuItem.score ? `${selectedMenuItem.score}/10` : "Not set"}
              </p>

              <p>
                <strong>价格：</strong>
                {selectedMenuItem.price ? `$${selectedMenuItem.price}` : "Not set"}
              </p>

              <p>
                <strong>备注：</strong>
                {selectedMenuItem.note || "Not set"}
              </p>

              <p>
                <strong>添加人：</strong>
                {selectedMenuItem.profiles?.name || "Unknown"}
              </p>
            </div>
          </section>
        ) : null}
      </>
    )
  }

  function renderSettingsPage() {
  return (
    <>
      <section className="card">
        <button className="secondary-button" onClick={() => setPage("home")}>
          Back
        </button>

        <h2 className="detail-title">Settings</h2>
        <p className="muted">这里之后会用来管理分类和标签。</p>
      </section>

      <section className="card">
  <h2>Tags</h2>
  <p className="muted">这里可以增加新的标签。</p>

  <div className="row">
    <input
      value={newTagName}
      onChange={(event) => setNewTagName(event.target.value)}
    />

    <button onClick={addTag}>Add tag</button>
  </div>

  <div className="settings-list">
    {tags.map((tag) => (
      <div className="settings-item" key={tag.id}>
        <span>{tag.name}</span>
      </div>
    ))}
  </div>
</section>

      <section className="card">
        <h2>Categories</h2>
        <p className="empty">这里之后可以增加和编辑分类。</p>
      </section>
    </>
  )
}

  return (
    <main className="app">
      {renderHero()}

      {page === "home" ? renderHome() : null}
      {page === "add" ? renderAddPage() : null}
      {page === "detail" ? renderDetailPage() : null}
      {page === "settings" ? renderSettingsPage() : null}
    </main>
  )
}

export default App