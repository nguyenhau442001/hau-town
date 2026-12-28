/* DATA: nội dung thuần của game (nhân vật, đồ, nhiệm vụ, lời thoại). Tiền tính bằng nghìn đồng.
   Cảnh thoại: {npc,text,alt:[{flag,text}],choices:[{label,hint,cost,tire,check:{stat,need,aff},fx,ok,fail,failFx,next}]}
   cost: tiền phải có, tire: thể lực bỏ ra, check: thử thách chỉ số, fx: hệ quả */
(function(){
const DATA={};

/* ---------- nhân vật ---------- */
DATA.npcs={
  baHai:{name:'Bà Hai',role:'Chủ nhà trọ',area:'hem',look:{k:1,tor:'#8d5a97',up:'#8d5a97',fo:0,col:'#a673b0',pants:'#2f2a3a',hair:'#b9b4bd',hs:'bun',skin:'#f3cba9',act:'fold'}},
  chuTu:{name:'Chú Tư',role:'Cơm tấm đầu hẻm',area:'hem',look:{k:1,tor:'#f4f1e8',up:'#f4f1e8',fo:0,col:'#f4f1e8',pants:'#3f5f8a',hair:'#4a4650',hs:'short',skin:'#e9b88f',hat:'cap',hatc:'#d6453d'}},
  beNa:{name:'Bé Na',role:'Trùm ve chai nhí',area:'hem',scale:.72,look:{k:1,tor:'#ffd23f',up:'#ffd23f',fo:0,col:'#ff8f5a',pants:'#3b7bff',hair:'#2f2932',hs:'bun',skin:'#f0c39b',act:'wave'}},
  coDieu:{name:'Cô Diệu',role:'Sạp quần áo',area:'cho',look:{k:2,tor:'#e0457b',up:'#e0457b',fo:'#e0457b',col:'#ffd9e6',pants:'#f4efe4',hair:'#5a3428',hs:'long',skin:'#ffdcc2'}},
  anhTai:{name:'Anh Tài',role:'Thợ sửa xe',area:'bay',look:{k:1,tor:'#39536e',up:'#39536e',fo:0,col:'#39536e',pants:'#2b2c36',hair:'#26222b',hs:'short',skin:'#d9a57c',act:'fold'}},
  anhPhat:{name:'Anh Phát',role:'Xe ôm ngã tư',area:'bay',look:{k:0,tor:'#f4f1e8',up:'#2f8f6b',fo:'#2f8f6b',col:'#f4f1e8',pants:'#4a4038',hair:'#2f2932',hs:'short',skin:'#d9a57c',hat:'helmet',hatc:'#ffb01f'}},
  coBa:{name:'Cô Ba',role:'Quán cà phê',area:'bay',look:{k:2,tor:'#f7e7c6',up:'#f7e7c6',fo:'#f7e7c6',col:'#fff8ea',pants:'#6b4a35',hair:'#4a3028',hs:'bun',skin:'#f3cba9',gl:1}},
  chuBayCa:{name:'Chú Bảy',role:'Sạp cá, vựa ve chai',area:'cho',look:{k:1,tor:'#5aa845',up:'#5aa845',fo:0,col:'#5aa845',pants:'#3a4152',hair:'#6d6870',hs:'short',skin:'#d9a57c',hat:'la',hatc:'#efdcab'}},
  anhLam:{name:'Anh Lâm',role:'Cảnh sát giao thông',area:'cv',look:{k:1,tor:'#d8b25a',up:'#d8b25a',fo:0,col:'#d8b25a',pants:'#c9a24c',hair:'#26222b',hs:'short',skin:'#e0ad84',hat:'helmet',hatc:'#ffffff'}},
  chiVy:{name:'Chị Vy',role:'Đội đá cầu công viên',area:'cv',look:{k:1,tor:'#19b8a6',up:'#19b8a6',fo:0,col:'#ffffff',pants:'#23345c',hair:'#4a3028',hs:'long',skin:'#f3cba9'}},
  cuSau:{name:'Cụ Sáu',role:'Cao thủ chạy bộ và cờ tướng',area:'cv',look:{k:2,tor:'#ffffff',up:'#ffffff',fo:'#ffffff',col:'#ffffff',pants:'#f4efe4',hair:'#dcd6c8',hs:'short',skin:'#e0ad84',act:'fold'}}
};

/* ---------- tạo nhân vật ---------- */
DATA.stats={
  theLuc:{name:'Thể lực',desc:'Tăng năng lượng tối đa, chạy bộ nhanh hơn.'},
  duyen:{name:'Duyên',desc:'Trả giá dễ hơn, nói chuyện dễ lọt tai.'},
  lanhLoi:{name:'Lanh lợi',desc:'Thêm thời gian giao đơn, xoay xở khéo hơn.'}
};
DATA.presets={
  hair:[{id:'renoi',name:'Rẽ ngôi',hs:''},{id:'ngan',name:'Cắt gọn',hs:'short'},{id:'bui',name:'Búi cao',hs:'bun'},{id:'dai',name:'Tóc dài',hs:'long'}],
  hairColor:[{id:'den',name:'Đen',hex:'#26222b'},{id:'nau',name:'Nâu trầm',hex:'#4a3028'},{id:'hatde',name:'Hạt dẻ',hex:'#7a4b32'},{id:'khoi',name:'Xám khói',hex:'#777483'}],
  skin:[{id:'sang',name:'Sáng',hex:'#ffdcc2'},{id:'vang',name:'Vàng ấm',hex:'#f3cba9'},{id:'mat',name:'Mật ong',hex:'#e0ad84'},{id:'nau',name:'Bánh mật',hex:'#c68a62'}],
  glasses:[{id:'co',name:'Đeo kính',gl:1},{id:'khong',name:'Không kính',gl:0}],
  classes:[
    {id:'taixe',name:'Tài xế',desc:'Nhìn đèn đỏ là biết còn mấy giây.',perk:'Mỗi đơn giao được thêm 10% tiền công.',stats:{theLuc:3,duyen:2,lanhLoi:5}},
    {id:'danbuon',name:'Dân buôn',desc:'Chưa hỏi giá đã biết giá.',perk:'Trả giá: người bán vui sẵn, thêm 1 lượt.',stats:{theLuc:2,duyen:5,lanhLoi:3}},
    {id:'thethao',name:'Dân thể thao',desc:'Sáng chạy bộ, chiều vác đồ giùm cả hẻm.',perk:'Chạy bộ nhanh hơn 15%, đỡ mệt hơn 15%.',stats:{theLuc:5,duyen:3,lanhLoi:2}}
  ],
  def:{hs:'',hair:'#26222b',skin:'#ffdcc2',gl:1}
};

/* ---------- đồ ---------- */
DATA.clothes=[
  {id:'ao_cu',name:'Áo thun cũ',slot:'ao',price:0,start:true,look:{k:1,tor:'#9aa3ad',up:'#9aa3ad',fo:0,col:'#87909a',pants:'#4d5464'},stat:{},desc:'Giặt nhiều tới mức quên màu gốc.'},
  {id:'so_mi_soc',name:'Sơ mi sọc xanh',slot:'ao',price:170,look:{k:2,tor:'stripe',up:'stripe',fo:0,col:'#f7f9fc',pants:'#2f2a2b'},stat:{lanhLoi:1},desc:'Sọc dọc nên nhìn ai cũng siêng.'},
  {id:'polo_den',name:'Polo đen, quần trắng',slot:'ao',price:200,look:{k:1,tor:'#2b2d38',up:'#2b2d38',fo:0,col:'#2b2d38',pants:'#f4efe4'},stat:{duyen:1},desc:'Đẹp, miễn đừng ăn bún bò.'},
  {id:'khoac_be',name:'Khoác be, sơ mi trắng',slot:'ao',price:270,look:{k:0,tor:'#fbfbfa',up:'#e6d6bb',fo:'#e6d6bb',col:'#fbfbfa',pants:'#2b2c36'},stat:{duyen:1,lanhLoi:1},desc:'Mặc vô là muốn đi cà phê liền.'},
  {id:'thun_vang',name:'Áo thun vàng nắng',slot:'ao',price:140,look:{k:1,tor:'#ffd23f',up:'#ffd23f',fo:0,col:'#f2b91e',pants:'#3f5f8a'},stat:{theLuc:1},desc:'Đứng xa cả con đường vẫn thấy.'},
  {id:'do_the_thao',name:'Bộ thể thao xanh',slot:'ao',price:290,need:3,look:{k:0,tor:'#f4f7fb',up:'#2f6fd6',fo:'#2f6fd6',col:'#2f6fd6',pants:'#23345c'},stat:{theLuc:2},desc:'Mặc vô tự nhiên muốn hít đất.'},
  {id:'so_mi_bien',name:'Sơ mi đi biển',slot:'ao',price:240,need:3,look:{k:2,tor:'#19b8a6',up:'#19b8a6',fo:0,col:'#d8fff6',pants:'#f1e3c4'},stat:{duyen:2},desc:'Biển thì xa, mặc trước cho mát.'},
  {id:'khoac_do',name:'Khoác đỏ phố đêm',slot:'ao',price:380,need:5,look:{k:0,tor:'#23242e',up:'#c93a3a',fo:'#c93a3a',col:'#23242e',pants:'#23242e'},stat:{duyen:1,lanhLoi:2},desc:'Đèn xe rọi vô là lên hình.'},
  {id:'do_via',name:'Đồ vía đi đám cưới',slot:'ao',price:560,need:7,look:{k:0,tor:'#fbfbfa',up:'#1f2f57',fo:'#1f2f57',col:'#fbfbfa',pants:'#1f2f57'},stat:{duyen:3,lanhLoi:1},desc:'Bảo đảm được xếp ngồi bàn gần sân khấu.'},
  {id:'non_la',name:'Nón lá',slot:'non',price:45,look:{hat:'la',hatc:'#efdcab'},stat:{theLuc:1},desc:'Che nắng, che mưa, quạt luôn cũng được.'},
  {id:'mu_cu',name:'Mũ bảo hiểm cũ',slot:'non',price:35,look:{hat:'helmet',hatc:'#8b98a6'},stat:{},helmet:1,desc:'Có là tự đội khi lên xe, khỏi lo bị phạt.'},
  {id:'non_ket_den',name:'Nón kết đen',slot:'non',price:85,look:{hat:'cap',hatc:'#23242e'},stat:{lanhLoi:1},desc:'Cứu tinh của những sáng chưa gội đầu.'},
  {id:'non_ket_do',name:'Nón kết đỏ',slot:'non',price:95,need:2,look:{hat:'cap',hatc:'#d6453d'},stat:{duyen:1},desc:'Chú Tư cũng có một cái y chang.'},
  {id:'non_bao_hiem',name:'Mũ bảo hiểm xịn',slot:'non',price:150,look:{hat:'helmet',hatc:'#f7f9fc'},stat:{},safe:1,helmet:1,desc:'Có là tự đội khi lên xe. Va quẹt chỉ mất một nửa.'},
  {id:'kinh_nua_gong',name:'Kính nửa gọng',slot:'kinh',price:110,look:{gl:1},stat:{lanhLoi:1},desc:'Nhìn số nhà từ đầu hẻm.'},
  {id:'kinh_ap_trong',name:'Kính áp tròng',slot:'kinh',price:130,need:2,look:{gl:0},stat:{duyen:1},desc:'Có đeo mà không ai biết.'},
  {id:'toc_hat_de',name:'Nhuộm hạt dẻ, rẽ ngôi',slot:'toc',price:120,look:{hs:'',hair:'#7a4b32'},stat:{duyen:1},desc:'Cô Diệu quen tiệm nên có luôn thợ tại sạp.'},
  {id:'toc_bach_kim',name:'Nhuộm bạch kim, cắt gọn',slot:'toc',price:190,need:4,look:{hs:'short',hair:'#dcd6c8'},stat:{duyen:1,lanhLoi:1},desc:'Bà Hai sẽ hỏi có sao hông con.'},
  {id:'toc_bui_tim',name:'Búi cao tím khói',slot:'toc',price:160,need:3,look:{hs:'bun',hair:'#6f5a8c'},stat:{duyen:1},desc:'Gió ngã tư thổi cũng không rối.'},
  {id:'toc_dai_den',name:'Nối tóc dài đen',slot:'toc',price:150,need:2,look:{hs:'long',hair:'#26222b'},stat:{duyen:1},desc:'Dài mượt, nhớ cột lại khi chạy xe.'}
];
DATA.food=[
  {id:'tra_da',name:'Trà đá',price:3,energy:5,fill:4,drink:1,at:['chuTu','coBa'],desc:'Quốc hồn của vỉa hè.'},
  {id:'banh_mi',name:'Bánh mì thịt',price:20,energy:26,fill:35,at:['coBa'],desc:'Nhiều đồ chua, ít ớt.'},
  {id:'com_tam',name:'Cơm tấm sườn trứng',price:35,energy:48,fill:50,at:['chuTu'],desc:'Mỡ hành chan tận tình.'},
  {id:'ca_phe',name:'Cà phê sữa đá',price:18,energy:14,fill:6,drink:1,at:['coBa'],buff:3,desc:'Tỉnh táo 3 giờ: Lanh lợi +1.'},
  {id:'bun_bo',name:'Tô bún bò đặc biệt',price:55,energy:80,fill:75,at:['chuTu'],desc:'Ăn xong khỏi ăn tối.'}
];
/* xe chạy hằng ngày: tên nhại cho vui, không phải hãng thật. top: cộng tốc độ */
DATA.xe=[
  {id:'cu',name:'Xe cũ của ba',price:0,start:1,top:0,paint:'#5b7fa6',desc:'Nổ máy phải năn nỉ, nhưng chưa bỏ ai giữa đường.'},
  {id:'wave',name:'Guây An Pha',price:260,need:2,top:.7,paint:'#c8433a',desc:'Uống xăng như uống trà đá. Cả nước ai cũng từng ngồi.'},
  {id:'ab',name:'Ây Bì 125',price:620,need:4,top:1.3,paint:'#2b2f3d',desc:'Tay ga, có cốp, bật đèn là thấy mình trẻ ra.'},
  {id:'vespa',name:'Vét Bà cổ điển',price:850,need:5,top:1,paint:'#8fd3c0',desc:'Chạy không lẹ nhất, mà đậu trước quán cà phê thì đẹp nhất.'},
  {id:'sh',name:'Ét Hát 150',price:1300,need:6,top:2,paint:'#f4f1ea',desc:'Bà Hai thấy là hỏi: trúng số hả con?'},
  {id:'camry',name:'Toi Ô Ta Cam Rì',price:2800,need:8,top:2.4,car:1,paint:'#e9ecf1',desc:'Ô tô. Mưa không ướt, khỏi đội mũ, nhưng hẻm nhỏ vô không lọt.'},
  {id:'mec',name:'Mẹt Xê Đét',price:5200,need:10,top:3.2,car:1,paint:'#1d2029',desc:'Ô tô sang. Đi giao cơm tấm bằng xe này thì khách tưởng nhầm nhà.'}
];
/* chỗ đi học, đi làm, đi chơi. x,z: ước chừng, game tự lấy cửa nhà gần nhất. open: [mở, đóng) */
DATA.places={
  truong:{name:'Trung tâm Anh ngữ Hé Lô',sign:'Hé Lô',sub:'Anh ngữ',color:'#1b6fd0',x:100.6,z:-118.9,open:[7,21],desc:'Đi học: 2 tiếng, 40k'},
  congty:{name:'Công ty Bao La',sign:'Bao La',sub:'Văn phòng',color:'#33415f',x:69.5,z:-240.9,open:[7,15],desc:'Đi làm: 4 tiếng, có lương'},
  karaoke:{name:'Karaoke Hát Cho Đã',sign:'Hát Cho Đã',sub:'Karaoke',color:'#b3247e',x:-11.2,z:30.2,open:[11,26],desc:'Rủ hàng xóm đi hát'},
  cafe:{name:'Cà phê Ka Ti Nắng',sign:'Ka Ti Nắng',sub:'Trà và cà phê',color:'#14616b',x:213.4,z:-194.3,open:[7,23],desc:'Ngồi máy lạnh, rủ bạn càng vui'}
};
/* app hẹn hò: hồ sơ hư cấu, ai cũng là người lớn */
DATA.crush=[
  {id:'nhien',name:'An Nhiên',sex:'nu',seek:'nam',age:26,bio:'Thích mèo, ghét trễ hẹn. Hay đi trễ.',like:'nghe'},
  {id:'thu',name:'Minh Thư',sex:'nu',seek:'caHai',age:27,bio:'Đọc sách, uống trà, tìm người biết im lặng đúng lúc.',like:'nghe'},
  {id:'linh',name:'Diệu Linh',sex:'nu',seek:'nam',age:25,bio:'Cung Song Ngư. Nếu bạn hỏi lại cung gì thì thôi khỏi.',like:'hoi'},
  {id:'my',name:'Hà My',sex:'nu',seek:'nam',age:28,bio:'Làm bánh cuối tuần. Bánh nở thì mời, bánh xẹp thì cũng mời.',like:'gion'},
  {id:'tram',name:'Bảo Trâm',sex:'nu',seek:'caHai',age:26,bio:'Hát karaoke 98 điểm. Máy chấm, không phải mình tự khai.',like:'gion'},
  {id:'vy',name:'Tường Vy',sex:'nu',seek:'nu',age:27,bio:'Leo núi, trồng xương rồng, trả lời tin nhắn chậm hơn cả hai.',like:'hoi'},
  {id:'khang',name:'Khang',sex:'nam',seek:'nu',age:28,bio:'Tập gym năm buổi một tuần, nhắc chuyện đó bảy lần một ngày.',like:'hoi'},
  {id:'quan',name:'Quân',sex:'nam',seek:'caHai',age:29,bio:'Nhiếp ảnh dạo. Chụp đồ ăn trước, ăn sau.',like:'gion'},
  {id:'bao',name:'Gia Bảo',sex:'nam',seek:'nu',age:27,bio:'Hướng nội, trừ lúc cầm micro.',like:'gion'},
  {id:'phuc',name:'Hoàng Phúc',sex:'nam',seek:'nu',age:26,bio:'Nuôi một con cá vàng tên Đại Ca. Đại Ca chưa thích ai bao giờ.',like:'nghe'},
  {id:'duy',name:'Nhật Duy',sex:'nam',seek:'caHai',age:28,bio:'Biết sửa quạt, biết nấu mì, chưa biết mở lời.',like:'nghe'},
  {id:'son',name:'Thái Sơn',sex:'nam',seek:'nam',age:27,bio:'Chạy bộ sáu giờ sáng. Tìm người chịu dậy, hoặc chịu chờ.',like:'hoi'}
];
/* người phía sau càm ràm khi đèn xanh mà không chạy: càng lâu càng gắt */
DATA.honk=[['Xanh rồi kìa!','Đi đi bạn ơi!','Đèn xanh rồi đó!'],['Ngủ hả trời?','Coi điện thoại hả?','Đi lẹ giùm cái!','Chờ xanh hơn nữa hả?'],['Trời ơi là trời!','Mua luôn khúc đường này hả?','Cơm nguội hết rồi nè!','Bộ xe hết xăng hả?','Tui trễ làm rồi nè!']];
DATA.bike=[
  {id:'lop',name:'Lốp gai bám đường',price:120,kind:'phu',desc:'Trời mưa chạy gần như trời ráo.'},
  {id:'may1',name:'Vệ sinh máy, thay nhớt',price:180,kind:'may',desc:'Xe chạy nhanh hơn 1,2.'},
  {id:'may2',name:'Đôn nòng nhẹ',price:420,kind:'may',need:4,req:'may1',desc:'Xe chạy nhanh hơn 1,8 nữa. Vẫn đúng luật.'},
  {id:'thung',name:'Thùng giữ nhiệt',price:200,kind:'phu',box:true,desc:'Đồ ăn còn nóng: tiền công tăng 10%.'},
  {id:'son_do',name:'Sơn đỏ ớt',price:80,kind:'son',paint:'#d6453d',desc:'Không nhanh hơn, chỉ có cảm giác nhanh hơn.'},
  {id:'son_xanh',name:'Sơn xanh ngọc',price:80,kind:'son',paint:'#19b8a6',desc:'Màu của mấy ông già đi câu.'},
  {id:'son_vang',name:'Sơn vàng nghệ',price:80,kind:'son',paint:'#ffb01f',desc:'Đậu đâu cũng tìm ra.'}
];
DATA.room=[
  {id:'nem',name:'Nệm lò xo',price:160,desc:'Ngủ dậy dư 12 năng lượng.'},
  {id:'quat',name:'Quạt đứng',price:120,desc:'Ngủ trưa hồi nhiều gấp rưỡi.'},
  {id:'cay',name:'Chậu cây kiểng',price:60,desc:'Nhìn xanh mát, đỡ mệt hơn 8%.'},
  {id:'den',name:'Đèn bàn',price:80,desc:'Kinh nghiệm nhận được tăng 8%.'},
  {id:'tv',name:'Tivi cũ',price:320,need:3,desc:'Có chuyện để tám: Duyên +1.'},
  {id:'poster',name:'Tranh treo tường',price:45,desc:'Chào hỏi mỗi ngày tăng thêm 1 thân thiết.'},
  {id:'tu',name:'Tủ quần áo',price:200,need:2,desc:'Đồ luôn thẳng thớm: mua đồ rẻ hơn 5%.'},
  {id:'banlam',name:'Bàn làm việc',price:240,need:2,desc:'Tính đường đi trước: Lanh lợi +1.'}
];

/* ---------- danh hiệu, kỹ năng ---------- */
DATA.titles=[
  {id:'tanbinh',name:'Tân binh',quest:0,pay:0,desc:'Mới tới, còn hỏi đường.'},
  {id:'nguoiquen',name:'Người quen',quest:2,pay:.05,desc:'Tiền công +5%. Bà con nhớ mặt.'},
  {id:'dankhu',name:'Dân khu này',quest:4,pay:.1,desc:'Tiền công +10%. Đồ ăn bớt 10%.'},
  {id:'thodia',name:'Thổ địa',quest:5,pay:.2,desc:'Tiền công +20%. Đồ ăn bớt 20%.'}
];
DATA.skills=[
  {id:'duongTat',name:'Rành đường tắt',desc:'Mỗi bậc thêm 10% thời gian giao đơn.',lv:[2,5,9]},
  {id:'matTinh',name:'Mắt tinh ve chai',desc:'Mỗi bậc bán ve chai được giá hơn 20%.',lv:[2,6,10]},
  {id:'chemGio',name:'Chém gió có duyên',desc:'Mỗi bậc tăng 7% cơ hội khi thuyết phục, trả giá thêm 1 lượt.',lv:[3,6,11]},
  {id:'daiSuc',name:'Dai sức',desc:'Mỗi bậc bớt 10% năng lượng tiêu hao.',lv:[3,7,10]},
  {id:'khachQuen',name:'Khách quen',desc:'Mỗi bậc tăng tiền boa khi giao sớm.',lv:[4,7,11]},
  {id:'tayLaiMua',name:'Tay lái mưa',desc:'Mỗi bậc tăng 8% tiền công khi trời mưa, xe bớt trơn.',lv:[4,8,12]}
];

/* ---------- nhiệm vụ ---------- */
const T=(npc,scene,text)=>({type:'talk',npc,scene,text});
DATA.quests=[
  {id:'m1',main:true,title:'Tân binh xóm trọ',text:'Hai trăm ngàn, một chiếc xe cà tàng và một căn phòng cuối hẻm. Bắt đầu thôi.',reward:{money:30,xp:60},steps:[
    T('baHai','m1_hai','Gặp bà Hai nhận phòng'),
    T('chuTu','m1_tu','Tìm việc ở quán cơm chú Tư'),
    {type:'deliver',n:2,text:'Giao 2 phần cơm'},
    T('chuTu','m1_tu2','Quay lại gặp chú Tư'),
    {type:'sleep',n:1,text:'Về phòng ngả lưng một giấc'}]},
  {id:'m2',main:true,title:'Người đẹp vì lụa',text:'Muốn khách tin thì cái áo cũng phải biết nói chuyện.',reward:{money:40,xp:90},steps:[
    T('chuTu','m2_tu','Nghe chú Tư góp ý'),
    {type:'buy',n:1,text:'Mua một món ở sạp cô Diệu'},
    T('coDieu','m2_dieu','Khoe đồ mới với cô Diệu'),
    T('beNa','m2_na','Ra sân sau học nghề ve chai với bé Na'),
    {type:'scrap',n:5,text:'Lượm 5 món ve chai'},
    T('beNa','m2_na2','Chia phần với bé Na'),
    {type:'deliver',n:3,text:'Mặc đồ mới đi giao 3 đơn'}]},
  {id:'m3',main:true,title:'Xe cà tàng, người đàng hoàng',text:'Ngã tư Bảy Hiền có luật riêng, và có người đang đi hỏi mua cả con hẻm.',reward:{money:50,xp:120},steps:[
    T('anhPhat','m3_phat','Chào hỏi anh Phát ở ngã tư'),
    T('anhTai','m3_tai','Đưa xe cho anh Tài coi'),
    {type:'upgrade',n:1,text:'Nâng cấp xe ở tiệm anh Tài'},
    {type:'deliver',n:5,text:'Chạy 5 đơn thử xe'},
    T('anhPhat','m3_phat2','Anh Phát có chuyện muốn nói')]},
  {id:'m4',main:true,title:'Tờ giấy bán hẻm',text:'Bà Hai tính bán dãy trọ. Muốn giữ lại thì cả hẻm phải chung tay.',reward:{money:60,xp:150},steps:[
    T('baHai','m4_hai','Hỏi thẳng bà Hai'),
    T('chuBayCa','m4_bay','Rủ chú Bảy góp quỹ'),
    T('coBa','m4_ba','Nhờ cô Ba đặt thùng góp quỹ'),
    {type:'deliver',n:6,text:'Chạy 6 đơn gây quỹ'},
    T('baHai','m4_hai2','Đưa quỹ cho bà Hai')]},
  {id:'m5',main:true,title:'Thổ địa',text:'Sửa mái, treo đèn, dọn mâm. Tối nay cả hẻm ăn chung.',reward:{money:150,xp:220},steps:[
    T('anhTai','m5_tai','Cùng anh Tài sửa mái và ống nước'),
    {type:'scrap',n:8,text:'Gom 8 món làm đèn trang trí'},
    {type:'decor',n:3,text:'Có 3 món nội thất trong phòng đón khách'},
    {type:'deliver',n:5,text:'Chở 5 chuyến đồ tiệc'},
    T('chuTu','m5_tu','Chốt mâm cơm với chú Tư'),
    T('baHai','m5_hai','Vô tiệc, nghe bà Hai tuyên bố')]},
  {id:'s_ca',main:false,title:'Mẻ cá chạy nắng',text:'Cá tươi không đợi ai. Chú Bảy cần người giao gấp.',npc:'chuBayCa',after:1,ask:'Chú cần con phụ gì hông?',intro:'Có chớ! Hai mối quen đặt cá mà thằng cháu chú ngủ quên. Con giao giùm chú hai đơn, đơn nào của chú Tư cũng được, tiện đường ghé luôn.',reward:{xp:50},steps:[
    {type:'deliver',n:2,text:'Giao 2 đơn'},T('chuBayCa','s_ca','Báo lại chú Bảy')]},
  {id:'s_vo',main:false,title:'Cuốn vở của Na',text:'Bé Na để dành tiền mua vở mới.',npc:'beNa',after:2,ask:'Na đang để dành tiền chi vậy?',intro:'Dạ mua vở! Vở cũ em viết tới bìa luôn rồi. Sếp lượm giùm em 6 món nữa là đủ á.',reward:{xp:50},steps:[
    {type:'scrap',n:6,text:'Lượm 6 món cho Na'},T('beNa','s_vo','Đưa đồ cho Na')]},
  {id:'s_muoi',main:false,title:'Cà phê muối, bản thử số 7',text:'Cô Ba cần một cái lưỡi trung thực. Hoặc một cái miệng ngọt.',npc:'coBa',after:1,ask:'Ly gì mà cô Ba nhìn căng thẳng vậy?',intro:'Cà phê muối bản số 7. Sáu bản trước… thôi đừng nhắc. Con đem cho thằng Phát uống thử, coi mặt nó rồi về kể cô nghe.',reward:{xp:50},steps:[
    T('anhPhat','s_muoi1','Mời anh Phát uống thử'),T('coBa','s_muoi2','Kể lại cho cô Ba')]},
  {id:'s_cole',main:false,title:'Cây cờ lê 14',text:'Anh Tài mất cây cờ lê gia truyền, đời ông nội mua lộn size.',npc:'anhTai',after:3,ask:'Anh Tài kiếm gì dưới gầm xe vậy?',intro:'Cây cờ lê 14 của ông nội anh! Bữa chú Bảy mượn sửa cái cân, giờ hỏi thì chú giả bộ nghe điện thoại. Em ra chợ hỏi giùm anh.',reward:{xp:60},steps:[
    T('chuBayCa','s_cole1','Hỏi chú Bảy về cây cờ lê'),T('anhTai','s_cole2','Đem cờ lê về cho anh Tài')]},
  {id:'s_luat',main:false,title:'Mười hai điểm trên tấm bằng',text:'Bằng lái có 12 điểm. Giữ được nó cũng là một nghề.',npc:'anhLam',after:0,ask:'Dạ anh, khu này bắt gắt lắm hả?',intro:'Gắt chớ. Công viên đông ông bà già với con nít, chạy ẩu là có chuyện. Bằng lái em có 12 điểm, sai là trừ. Trả lời anh ba câu, rồi chạy cho đàng hoàng ba đơn coi.',reward:{money:40,xp:60},steps:[
    {type:'quiz',n:1,npc:'anhLam',text:'Trả lời 3 câu hỏi luật của anh Lâm'},{type:'clean',n:3,npc:'chuTu',text:'Giao 3 đơn liền không bị phạt'},T('anhLam','s_luat','Báo lại anh Lâm')]},
  {id:'s_cau',main:false,title:'Trái cầu không chạm đất',text:'Đội đá cầu của chị Vy thiếu một chân.',npc:'chiVy',after:0,ask:'Đội mình còn thiếu người hông chị?',intro:'Thiếu dữ luôn! Thằng kia mới đá trúng cái bánh kem sinh nhật người ta nên nghỉ rồi. Em tâng với chị tám cái liền không rớt là vô đội.',reward:{xp:60},steps:[
    {type:'kick',n:1,npc:'chiVy',text:'Đá cầu với chị Vy được 8 cái liền'},T('chiVy','s_cau','Nói chuyện với chị Vy')]},
  {id:'s_ho',main:false,title:'Một vòng hồ của cụ Sáu',text:'Cụ Sáu chạy vòng hồ này từ hồi hồ chưa có nước.',npc:'cuSau',after:0,ask:'Cụ chạy bộ mỗi ngày hả cụ?',intro:'Bảy mươi tám tuổi, sáng nào cũng một vòng hồ. Thanh niên bây giờ chạy xe thì lẹ, chạy bộ thì thở như cái ống bơm. Con chạy thử một vòng coi, cụ bấm giờ.',reward:{xp:60},steps:[
    {type:'run',n:1,npc:'cuSau',text:'Chạy một vòng hồ kịp giờ'},T('cuSau','s_ho','Nghe cụ Sáu nhận xét')]}
];

/* ---------- cảnh thoại ---------- */
DATA.scenes={
  m1_hai:{npc:'baHai',text:'{ten} phải hông? Phòng con cuối hẻm đó. Một trăm rưỡi mỗi ba ngày, điện nước bà bao, mà đừng mở quạt rồi đi chơi nghen. Đưa bà trước một trăm làm tin được hông?',choices:[
    {label:'Dạ con gửi bà 100k luôn',hint:'Trừ vào kỳ tiền phòng đầu',cost:100,fx:{credit:100,aff:{baHai:10}},ok:'Đó, vậy có phải dễ thương hông. Chìa khóa nè. Kỳ đầu bà trừ lại cho. Đói thì ra chú Tư đầu hẻm, ổng đang kiếm người giao cơm.'},
    {label:'Bà cho con khất, con mới lên',check:{stat:'duyen',need:4},fx:{aff:{baHai:4}},ok:'Nhìn cái mặt là bà biết chưa ăn sáng rồi. Thôi vô ở đi, ba bữa nữa tính. Ra chú Tư mà xin việc.',fail:'Ai mới lên cũng nói câu đó, bà nghe hai chục năm rồi. Thôi vô ở đi, mà bà ghi sổ đó nghen. Ra chú Tư kiếm việc làm liền cho bà.',failFx:{aff:{baHai:-4}}},
    {label:'Con quét sân cho bà thay tiền cọc nha',hint:'Tốn 15 năng lượng',tire:15,fx:{aff:{baHai:7}},ok:'Ủa, quét sạch dữ. Người trước quét xong bà phải quét lại. Rồi, chìa khóa nè, ra chú Tư đầu hẻm hỏi việc đi con.'}]},
  m1_tu:{npc:'chuTu',text:'Người của bà Hai hả? Tốt, người bà Hai là chịu áp lực được rồi. Chú cần người giao cơm. Cơm nóng, đường kẹt, khách đói. Làm nổi hông?',choices:[
    {label:'Dạ nổi, chú đưa con hai phần',fx:{aff:{chuTu:5}},ok:'Gọn! Bấm nhận đơn ở đây, chạy tới chỗ đánh dấu. Trễ thì khách trả nửa tiền, mà mặt khách thì trả đủ.'},
    {label:'Cho con ứng trước ít tiền xăng được hông?',check:{stat:'lanhLoi',need:4},fx:{money:20},ok:'Tính kỹ dữ ha, vậy mới làm ăn được. Nè, hai chục. Giao hai phần rồi quay lại đây.',fail:'Xe con đậu đó, xăng còn nửa bình, chú ngó từ nãy rồi. Đi giao hai phần đi rồi tính.',failFx:{aff:{chuTu:-2}}}]},
  m1_tu2:{npc:'chuTu',text:'Hai phần, không đổ miếng canh nào. Ngày đầu mà vậy là được. Giờ con chọn đi: chú thưởng tiền, hay ngồi xuống ăn với chú một dĩa?',choices:[
    {label:'Dạ con xin tiền thưởng',hint:'Nhận 40k',fx:{money:40},ok:'Sòng phẳng. Cất kỹ, trong hẻm này gió nó cũng biết mượn tiền. Về ngả lưng đi, trưa nắng lắm.'},
    {label:'Con ăn với chú',hint:'Hồi 45 năng lượng, chú Tư quý hơn',fx:{energy:45,aff:{chuTu:12}},ok:'Vậy mới vui! Miếng sườn này chú để dành cho chú đó nghen. Ăn xong về ngủ một giấc cho khỏe.'}]},
  m2_tu:{npc:'chuTu',text:'Chú nói cái này đừng buồn. Hôm qua khách gọi hỏi "sao có ai lại đòi nợ". Tại cái áo đó con. Ra chợ gặp cô Diệu kiếm bộ khác đi.',choices:[
    {label:'Chú cho con mượn 50k mua đồ nha',hint:'Có tiền liền, chú Tư hơi xót',fx:{money:50,flag:'vayTu',aff:{chuTu:-3}},ok:'Trời, mới góp ý mà mất năm chục. Nè. Còn thiếu thì ra sân sau, bé Na chỉ cho lượm ve chai.'},
    {label:'Để con tự lo',hint:'Chú Tư nể',fx:{aff:{chuTu:6}},ok:'Có khí phách. Ra sân sau kiếm bé Na, con nhỏ đó coi vậy chứ giám đốc ve chai hẻm này.'}]},
  m2_na:{npc:'beNa',text:'Sếp muốn vô ngành hả? Ngành này cạnh tranh lắm. Lon thì ở hẻm, giấy thì ở chợ. Sếp lượm năm món, em chỉ chỗ bán không bị ép giá.',choices:[
    {label:'Dạ, em nghe lời giám đốc Na',fx:{aff:{beNa:8}},ok:'Hí hí. Chỗ nào lấp lánh là có hàng đó sếp. Đi lẹ kẻo mấy con mèo giành.'},
    {label:'Lượm xong chia sao đây?',check:{stat:'duyen',need:3},fx:{money:10,aff:{beNa:3}},ok:'Sếp khôn ghê. Thôi em đưa trước mười ngàn tiền hùn vốn nè. Xong mình chia tiếp.',fail:'Chưa làm mà đòi chia! Mẹ em nói người vậy hay đi làm sếp lắm. Lượm đi rồi tính.',failFx:{aff:{beNa:-2}}}]},
  m2_na2:{npc:'beNa',text:'Đủ năm món luôn! Bán chung với mớ của em được bốn chục ngàn. Mà sếp ơi, sáng nay có hai chú cầm thước dây đo hẻm mình á. Đo luôn chuồng mèo.',choices:[
    {label:'Na giữ hết đi, mua gì ăn',hint:'Na rất quý bạn',fx:{aff:{beNa:16},flag:'choNa'},ok:'Thiệt hông?! Vậy mai mốt em chỉ sếp chỗ lon bí mật. Còn hai chú đo hẻm, để em theo dõi cho.'},
    {label:'Chia đôi, mỗi người 20k',fx:{money:20,aff:{beNa:7}},ok:'Công bằng! Đối tác vậy mới bền. Để em hỏi thăm hai chú đo hẻm là ai.'},
    {label:'Lấy hết 40k, đang kẹt quá',hint:'Na buồn',fx:{money:40,aff:{beNa:-10}},ok:'Dạ… thôi sếp cứ lấy. Em còn cái bịch này nữa mà. Mai em lượm tiếp.'}]},
  m2_dieu:{npc:'coDieu',text:'Trời ơi nhìn khác liền! Đứng đây thêm chút cho khách khác thấy coi. Mà cưng ở dãy trọ bà Hai hả? Bả mới đem bán cho chị cái máy may cũ. Bà già đó thương cái máy lắm nha, chắc kẹt tiền dữ rồi.',choices:[
    {label:'Để con đứng làm mẫu, quảng cáo cho sạp',check:{stat:'duyen',need:4},fx:{money:50,aff:{coDieu:10}},ok:'Bán được ba cái liền! Nè, năm chục hoa hồng. Mai mốt mua đồ nhớ ghé, chị nói thách ít lại một chút.',fail:'Ờ… thôi cưng đứng lùi vô trong chút. Khách tưởng ma-nơ-canh bị hư. Mà nhớ để mắt bà Hai nghen.',failFx:{aff:{coDieu:3}}},
    {label:'Chị giữ cái máy may lại giùm bà Hai nha',hint:'Bà Hai sẽ biết chuyện này',fx:{aff:{baHai:10,coDieu:4},flag:'mayMay'},ok:'Ừ, chị cũng đâu nỡ bán. Chị để trong góc, bả cần thì qua lấy. Cưng sống được đó.'}]},
  m3_phat:{npc:'anhPhat',text:'Khoan khoan. Chạy đơn qua ngã tư này mấy bữa rồi mà chưa chào ai hết trơn. Ở đây anh em chờ khách theo thứ tự, em tính sao?',choices:[
    {label:'Em mời anh ly cà phê, em xin lỗi',hint:'Hết 20k',cost:20,fx:{aff:{anhPhat:12}},ok:'Vậy là biết điều. Rồi, từ nay em chạy hàng, anh chạy khách, không ai giành ai. Có đơn gấp anh chia cho. Mà xe em kêu như máy xay lúa, qua Tài coi đi.'},
    {label:'Anh thử hỏi đường em coi',check:{stat:'lanhLoi',need:5},fx:{aff:{anhPhat:9}},ok:'Trời, hẻm đó mà cũng biết né lô cốt! Rồi, công nhận. Có đơn gấp anh chia cho. Mà qua Tài coi xe đi, nó sắp rớt pô rồi.',fail:'Em mới chỉ anh đâm thẳng vô chợ cá. Thôi, chạy hàng đi, đừng chở khách là được. Mà qua Tài coi xe đi nha.',failFx:{aff:{anhPhat:-3}}},
    {label:'Vật tay, ai thắng nói gì cũng đúng',check:{stat:'theLuc',need:5},fx:{aff:{anhPhat:10}},ok:'Á á rồi rồi! Ăn gì khỏe dữ vậy? Được, từ nay đường ai nấy chạy. Có đơn gấp anh gọi. Qua Tài coi lại xe đi.',fail:'Ha! Về ăn thêm cơm chú Tư nha em. Thôi, có chơi là vui rồi. Qua Tài coi lại xe đi, nghe thấy ghê quá.',failFx:{energy:-8,aff:{anhPhat:4}}}]},
  m3_tai:{npc:'anhTai',text:'Để anh nghe thử. Tạch, tạch, khục. Ừm. Xe này không phải cũ, xe này là di tích. Em nâng cấp một món đi, món nào cũng được, kể cả sơn lại cho nó đỡ tủi.',choices:[
    {label:'Em phụ anh một buổi trừ tiền nha',hint:'Tốn 20 năng lượng, nhận 80k',tire:20,fx:{money:80,aff:{anhTai:8}},ok:'Tay chân được đó, vặn ốc không tuôn ren. Nè, tám chục. Giờ lựa đồ cho xe đi.'},
    {label:'Anh chỉ em món nào đáng tiền nhất đi',fx:{xp:20,aff:{anhTai:5}},ok:'Hỏi vậy mới đúng. Chạy nhiều thì vệ sinh máy, giao đồ ăn thì cái thùng, mùa mưa thì cặp lốp. Còn sơn thì… đáng tinh thần.'},
    {label:'Xe em còn ngon mà, anh nói quá',hint:'Anh Tài tự ái',fx:{aff:{anhTai:-4}},ok:'Ngon? Con ốc này rớt ra từ xe em nè, anh mới đạp trúng. Lựa món đi, anh làm đàng hoàng cho.'}]},
  m3_phat2:{npc:'anhPhat',text:'Lại đây nói nhỏ. Có ông môi giới muốn mua nguyên dãy trọ bà Hai, xây khách sạn. Ổng đưa anh hai trăm, biểu đi nói vô cho bà con chịu dọn. Anh chia em một trăm, em chỉ cần im thôi.',choices:[
    {label:'Cầm 100k rồi im',hint:'Có tiền, nhưng hẻm nhỏ không giấu được ai',fx:{money:100,flag:'banTin',aff:{anhPhat:4,baHai:-12}},ok:'Ừ… cầm đi. Mà nói thiệt, anh cầm cũng không ngon lành gì. Chắc em nên hỏi bà Hai một tiếng.'},
    {label:'Anh ăn cơm chú Tư mười năm rồi đó, trả lại đi',check:{stat:'duyen',need:5,aff:'anhPhat'},fx:{flag:'phatTheo',aff:{anhPhat:12,baHai:8},xp:20},ok:'…Trời, nói trúng chỗ đau. Được, chiều anh trả ổng. Em về hỏi bà Hai coi kẹt cỡ nào, anh em mình tính.',fail:'Em nói nghe hay, mà tiền học con anh ai đóng? Thôi, anh không nói vô, cũng không nói ra. Em tự hỏi bà Hai đi.',failFx:{aff:{baHai:4}}},
    {label:'Em không lấy, em về hỏi thẳng bà Hai',fx:{aff:{baHai:6,anhPhat:-2}},ok:'Thẳng tính ha. Ừ, đi đi. Đừng nói anh kể nghen. Mà thôi, nói cũng được.'}]},
  m4_hai:{npc:'baHai',text:'Ai nói con nghe? Ừ thì bà tính bán. Mái dột, ống nước bể, thợ đòi ba triệu. Bà già rồi, đâu gánh hoài được. Ký cái rẹt là khỏe.',alt:[{flag:'banTin',text:'Con hả. Bà nghe nói con có cầm tiền của ông môi giới. Hẻm này nhỏ lắm con. Ừ, bà tính bán. Mái dột, ống nước bể, ba triệu lận. Con còn muốn hỏi gì nữa?'},{flag:'mayMay',text:'Cô Diệu nói con xin giữ lại cái máy may cho bà. Bà… cảm ơn. Ừ, bà tính bán dãy trọ thiệt. Mái dột, ống nước bể, thợ đòi ba triệu, bà gánh hết nổi rồi.'}],choices:[
    {label:'Con trả lại tiền đó rồi. Con xin lỗi bà',hint:'Hết 100k, gỡ lại lòng tin',when:'banTin',cost:100,fx:{unflag:'banTin',aff:{baHai:20}},ok:'Biết sửa là được. Ngồi xuống đây. Con nói cả hẻm góp lại sửa hả? Bà không dám tin, mà con thử đi. Hỏi ông Bảy cá trước, ổng cứng đầu nhất.'},
    {label:'Bà cho con ba ngày, cả hẻm góp sửa',check:{stat:'duyen',need:5,aff:'baHai'},fx:{aff:{baHai:10},xp:20},ok:'Cả hẻm? Cái hẻm cãi nhau vì chỗ phơi đồ này hả? Ha… được, bà chờ. Hỏi ông Bảy cá trước đi, ổng gật là ai cũng gật.',fail:'Con nói thì hay lắm. Thôi bà chưa ký vội, nhưng bà không hứa. Muốn thử thì hỏi ông Bảy cá trước đi.',failFx:{aff:{baHai:2}}},
    {label:'Để con leo lên coi mái dột cỡ nào',hint:'Tốn 20 năng lượng',tire:20,fx:{aff:{baHai:12}},ok:'Xuống! Trời ơi té bây giờ! …Có ba chỗ thôi hả? Vậy đâu tới ba triệu. Thằng thợ này! Con đi hỏi bà con thử coi, ông Bảy cá trước.'}]},
  m4_bay:{npc:'chuBayCa',text:'Góp quỹ? Chú bán cá chớ đâu bán vàng. Hai chục năm nay hẻm đó thiếu chú ba ký cá lóc chưa trả. Mà… mày nói coi, sao chú phải góp?',choices:[
    {label:'Con khuân mấy thùng cá này vô cho chú',check:{stat:'theLuc',need:4},tire:12,fx:{aff:{chuBayCa:12},flag:'bayGop'},ok:'Một mình bốn thùng! Hồi trẻ chú cũng vậy, giờ cái lưng nó biết nói rồi. Được, chú góp. Qua cô Ba xin đặt cái thùng tiền đi.',fail:'Ê ê rớt! Cá lóc nó chạy kìa! …Ha ha, lâu rồi chợ mới vui vậy. Thôi chú góp, coi như tiền vé. Qua cô Ba xin đặt cái thùng tiền đi.',failFx:{aff:{chuBayCa:6}}},
    {label:'Hẻm mất thì ai mua cá của chú nữa?',check:{stat:'lanhLoi',need:5},fx:{aff:{chuBayCa:8},flag:'bayGop'},ok:'Ờ ha. Khách sạn nó ăn cá đông lạnh. Mày tính sâu đó. Rồi, chú góp. Qua cô Ba xin đặt thùng tiền đi.',fail:'Thì chú bán cho chỗ khác! …Mà chỗ khác ai cho chú thiếu tiền nước đá. Thôi góp ít nghen. Qua cô Ba hỏi đi.',failFx:{aff:{chuBayCa:2}}},
    {label:'Con mua mở hàng rồi mình nói chuyện',hint:'Hết 40k',cost:40,fx:{aff:{chuBayCa:14},flag:'bayGop'},ok:'Đó! Nói chuyện vậy chú mới nghe rõ. Chú góp, góp đàng hoàng. Qua cô Ba xin đặt cái thùng tiền đi.'}]},
  m4_ba:{npc:'coBa',text:'Thùng góp quỹ để ở quán cô hả? Được chứ. Mà dán chữ gì lên cho người ta chịu bỏ tiền vô? Khách cô toàn dân ngồi một ly từ sáng tới chiều.',choices:[
    {label:'"Góp một ly, giữ một hẻm"',hint:'Chân thành',fx:{aff:{coBa:10}},ok:'Nghe mà thương. Cô viết liền. Con chạy thêm vài đơn, ai hỏi thì kể chuyện hẻm mình nghe.'},
    {label:'"Không góp, wifi yếu ráng chịu"',check:{stat:'lanhLoi',need:4},fx:{money:30,aff:{coBa:8},flag:'wifi'},ok:'Ha ha ha! Mới dán năm phút mà đầy nửa thùng. Có khách gửi riêng con ba chục uống nước nè. Chạy đơn tiếp đi con.',fail:'Khách tưởng thiệt, đứng dậy về ba người. Thôi cô đổi câu khác. Con chạy thêm vài đơn gom quỹ nha.',failFx:{aff:{coBa:-2}}}]},
  m4_hai2:{npc:'baHai',text:'Thùng tiền đây hả? Có tờ năm trăm đồng luôn, chắc của con Na. Bà đếm rồi, còn thiếu chút đỉnh. Phần con… bà không ép.',choices:[
    {label:'Con góp 250k',hint:'Cả hẻm sẽ nhớ',cost:250,fx:{flag:'gopLon',aff:{baHai:18,chuTu:6,chuBayCa:6,coBa:6},xp:40},ok:'Tiền này con chạy bao nhiêu đơn… Thôi, bà không bán nữa. Bà nói là bà giữ lời. Kêu thằng Tài qua sửa mái đi con.'},
    {label:'Con góp 100k, còn lại con phụ sửa',cost:100,fx:{aff:{baHai:10,anhTai:4},xp:20},ok:'Vậy là đủ mua tôn rồi. Bà xé tờ giấy bán nè, thấy chưa? Kêu thằng Tài qua đi con.'},
    {label:'Con hết tiền rồi, con góp công',hint:'Không tốn tiền, sẽ mệt đó',fx:{energy:-25,aff:{baHai:8}},ok:'Có công là quý rồi. Khiêng mớ tôn cũ này giùm bà. Xong kêu thằng Tài qua, bà không bán nữa đâu.'}]},
  m5_tai:{npc:'anhTai',text:'Sửa xe thì anh rành, sửa mái thì anh… coi trên mạng rồi. Đứa nào leo, đứa nào giữ thang đây?',choices:[
    {label:'Em leo',check:{stat:'theLuc',need:5},tire:10,fx:{aff:{anhTai:12,baHai:6},xp:25},ok:'Khéo dữ! Ba chỗ dột vá xong trong một buổi. Giờ gom đồ cũ làm đèn treo đi, bé Na đòi đèn hình con mèo.',fail:'Em leo mà cái thang nó run hơn em. Thôi xuống, anh lên cho. Mái xong rồi, giờ gom đồ cũ làm đèn treo đi.',failFx:{aff:{anhTai:5}}},
    {label:'Em giữ thang, em tính đường ống',check:{stat:'lanhLoi',need:5},fx:{aff:{anhTai:10},money:40,xp:25},ok:'Nối vòng vậy đỡ được ba thước ống! Tiền dư anh chia em bốn chục. Giờ gom đồ cũ làm đèn treo nha.',fail:'Nước ra ngay cái ổ điện… may chưa đóng cầu dao. Thôi để anh. Em đi gom đồ cũ làm đèn treo đi.',failFx:{aff:{anhTai:2}}},
    {label:'Mình kêu thợ, em trả',hint:'Hết 120k, chắc ăn',cost:120,fx:{aff:{baHai:10,anhTai:4}},ok:'Có tiền có khác. Thợ làm mà anh đứng coi còn học được. Giờ gom đồ cũ làm đèn treo đi em.'}]},
  m5_tu:{npc:'chuTu',text:'Tối nay ba chục miệng ăn! Sườn chú có, gạo chú có, mà thiếu tay thiếu tiền. Con bên nào?',choices:[
    {label:'Con bao tiền sườn',hint:'Hết 150k',cost:150,fx:{aff:{chuTu:12,beNa:5,anhPhat:5},flag:'baoTiec'},ok:'Chơi lớn! Để chú ghi lên bảng: "Sườn tối nay {ten} mời". Vô kiếm bà Hai đi, bả thay áo mới rồi đó.'},
    {label:'Con đứng nướng với chú',hint:'Tốn 20 năng lượng',tire:20,fx:{aff:{chuTu:14}},ok:'Lật tay đó! Đúng rồi! Trời, khói bay tới ngã tư, thằng Phát chạy về kìa. Vô kiếm bà Hai đi con.'},
    {label:'Con lo bày bàn với kể chuyện cười',fx:{aff:{chuTu:6,beNa:6}},ok:'Việc nhẹ mà cũng có người phải làm. Ghế nhựa đỏ xếp hai hàng nghen. Xong vô kiếm bà Hai.'}]},
  m5_hai:{npc:'baHai',text:'Bà con im chút nghe bà nói! Dãy trọ này bà không bán. Mà bà cũng già rồi, phải có người lo chuyện hẻm. {ten}, hồi con tới chỉ có cái ba lô. Giờ con tính sao?',alt:[{flag:'banTin',text:'Bà con im chút nghe bà nói! Dãy trọ này bà không bán. Có người từng cầm tiền của ông môi giới, bà biết hết. Mà người đó vẫn ở lại vá mái, treo đèn. {ten}, chuyện cũ bà bỏ qua. Giờ con tính sao?'}],choices:[
    {label:'Con ở lại, con giữ quỹ hẻm cho',hint:'Cả hẻm quý bạn hơn, tiền phòng còn 100k mỗi kỳ',fx:{flag:'ketGiuHem',aff:{baHai:10,chuTu:10,beNa:10,coDieu:10,anhTai:10,anhPhat:10,coBa:10,chuBayCa:10}},ok:'Nghe chưa bà con! Từ nay hẻm có thổ địa rồi. Mà thổ địa cũng phải đóng tiền phòng nghen con.'},
    {label:'Con mở đội giao hàng của hẻm',hint:'Nhận 250k vốn hùn, tiền công +10%',fx:{flag:'ketDoiXe',money:250,aff:{anhPhat:12,anhTai:8,chuTu:8}},ok:'Làm ăn hả? Được! Đây, bà con hùn cho hai trăm rưỡi. Thằng Phát làm đội phó, bé Na làm giám sát. Thổ địa mà, phải lo cho hẻm chớ.'},
    {label:'Mai mốt con có đi đâu, con cũng về đây',hint:'Nhận 2 điểm chỉ số',fx:{flag:'ketVeNha',points:2,aff:{baHai:16,beNa:8}},ok:'Ừ. Đi đâu thì đi, phòng cuối hẻm bà để đó. Người biết đường về mới là thổ địa. Rồi, ăn đi, sườn nguội hết!'}]},
  s_ca:{npc:'chuBayCa',text:'Hai mối gọi lại khen cá còn quẫy! Chú trả công, tiền hay ân tình?',choices:[
    {label:'Dạ tiền',hint:'Nhận 45k',fx:{money:45,aff:{chuBayCa:4}},ok:'Bốn mươi lăm ngàn, hơi tanh chút mà xài được.'},
    {label:'Dạ ân tình',hint:'Chú Bảy mua ve chai giá cao hơn',fx:{aff:{chuBayCa:12},flag:'moiBay'},ok:'Khôn! Từ nay ve chai của mày chú cân dư tay một chút.'}]},
  s_vo:{npc:'beNa',text:'Đủ rồi sếp ơi! Mà tiệm nói vở mới lên giá, thiếu hai chục… Thôi em mua cuốn mỏng cũng được.',choices:[
    {label:'Bù cho Na 20k, mua cuốn dày',cost:20,fx:{aff:{beNa:15}},ok:'Trang đầu em ghi tên sếp nha! Ghi là "nhà tài trợ".'},
    {label:'Dắt Na đi trả giá với tiệm',check:{stat:'duyen',need:4},fx:{aff:{beNa:12},xp:15},ok:'Sếp nói cái cô bán vở cười luôn, tặng thêm cây viết! Em học được chiêu rồi đó.',fail:'Cô bán vở nói vở chứ đâu phải cá mà trả giá. Mà vui ghê sếp ha.',failFx:{aff:{beNa:6}}},
    {label:'Cuốn mỏng viết chữ nhỏ lại',fx:{aff:{beNa:2}},ok:'Dạ. Em viết chữ nhỏ như con kiến luôn.'}]},
  s_muoi1:{npc:'anhPhat',text:'Cà phê… muối? *uống một ngụm* … *nhìn xa xăm* … Anh thấy biển em ơi. Mà là lúc bị sóng úp.',choices:[
    {label:'Để em ghi lại nguyên văn',fx:{aff:{anhPhat:4}},ok:'Ghi thêm là uống hết ly vẫn được. Lạ lạ, cuốn cuốn.'},
    {label:'Anh uống thêm ngụm nữa cho chắc',fx:{aff:{anhPhat:2},xp:10},ok:'…Ủa, ngụm thứ hai ngon nha. Tại ngụm đầu anh chưa chuẩn bị tinh thần.'}]},
  s_muoi2:{npc:'coBa',text:'Sao, nó nói gì? Con cứ nói thiệt. Nói thiệt vừa vừa thôi.',choices:[
    {label:'Hơi mặn, bớt muối là ngon',hint:'Thật lòng',check:{stat:'duyen',need:3,aff:'coBa'},fx:{money:40,aff:{coBa:12}},ok:'Đúng chỗ cô nghi! Bản số 8 ra đời nhờ con. Cầm bốn chục uống nước nè.',fail:'Mặn? …Sáu người trước cũng nói vậy. Thôi, cô buồn năm phút rồi cô sửa.',failFx:{aff:{coBa:5}}},
    {label:'Tuyệt vời cô ơi, khỏi chỉnh!',hint:'Cô vui, còn khách thì chưa biết',fx:{aff:{coBa:6},flag:'phaMan'},ok:'Thiệt hả! Vậy mai cô bán luôn. In bảng hiệu bự luôn!'}]},
  s_cole1:{npc:'chuBayCa',text:'Cờ lê nào? À… cây sắt chú đang kê chân bàn đó hả? Rút ra là cân cá nghiêng, khách nói chú cân điêu.',choices:[
    {label:'Con mua cục gạch kê bàn thay cho chú',hint:'Hết 10k',cost:10,fx:{aff:{chuBayCa:8}},ok:'Gạch còn chắc hơn! Nè, cờ lê nè, hơi có mùi cá chút xíu.'},
    {label:'Để con chêm lại cái chân bàn',check:{stat:'lanhLoi',need:4},fx:{aff:{chuBayCa:8},xp:15},ok:'Hết cập kênh luôn! Hai chục năm nay chú tưởng tại cái nền.',fail:'Nghiêng qua bên kia rồi… Thôi cầm cờ lê đi, để chú kê cuốn lịch.',failFx:{aff:{chuBayCa:2}}}]},
  s_cole2:{npc:'anhTai',text:'Trời ơi cây 14! Sao nó có mùi cá lóc vậy? Kệ, ông nội về là mừng rồi. Em muốn gì anh đền ơn?',choices:[
    {label:'Anh cho em ít tiền công',hint:'Nhận 60k',fx:{money:60,aff:{anhTai:5}},ok:'Sáu chục, ông nội duyệt rồi.'},
    {label:'Mai mốt anh bớt tiền sửa xe là được',hint:'Đồ xe rẻ hơn 10%',fx:{aff:{anhTai:10},flag:'giamXe'},ok:'Chốt! Khách ruột, bớt mười phần trăm. Đừng nói ai nghen.'}]},
  s_luat:{npc:'anhLam',text:'Ba đơn, không một lỗi. Anh đứng đây mười năm, đếm trên đầu ngón tay. Nói thiệt, em chạy xe vì sợ phạt hay vì cái gì?',choices:[
    {label:'Dạ vì có người đợi em về ăn cơm',hint:'Trả lời thật lòng',fx:{aff:{anhLam:14,baHai:5},xp:20},ok:'…Ừ. Câu đó anh sẽ đem kể cho mấy đứa mới ra trường. Đi cẩn thận nghen em.'},
    {label:'Dạ vì phạt mắc quá anh ơi',fx:{aff:{anhLam:6},money:20},ok:'Ha ha! Thiệt thà cũng là một đức tính. Nè, tiền gửi xe hôm bữa dân phòng thu dư của em.'},
    {label:'Để em chỉ lại cho mấy anh em chạy đơn',check:{stat:'duyen',need:5},fx:{aff:{anhLam:12,anhPhat:6},points:1},ok:'Được vậy thì khu này khỏe. Anh Phát mà chịu nghe em là anh nể thiệt.',fail:'Anh Phát nghe xong hỏi lại "đèn vàng là chạy lẹ lên phải hông". Thôi, từ từ.',failFx:{aff:{anhLam:6}}}]},
  s_cau:{npc:'chiVy',text:'Tám cái liền! Vô đội rồi đó. Cuối tuần đội mình đá với đội Phú Nhuận, tụi nó thách ai thua bao nước mía. Em tính sao?',choices:[
    {label:'Em tập thêm với đội',hint:'Tốn 15 năng lượng, nhận 1 điểm chỉ số',tire:15,fx:{points:1,aff:{chiVy:10}},ok:'Chân em dẻo ra thấy rõ! Bên Phú Nhuận mà thấy là tụi nó xách nước mía qua trước.'},
    {label:'Em bao nước mía cả đội trước cho khí thế',cost:50,fx:{aff:{chiVy:16},xp:30},ok:'Chơi đẹp! Cả đội hô tên em nè. Hô hơi lớn, mấy cụ đánh cờ quay lại nhìn rồi.'},
    {label:'Mình đá cá nước mía với người coi đi chị',check:{stat:'lanhLoi',need:5},fx:{money:80,aff:{chiVy:6}},ok:'Bán được mười hai ly, chia em tám chục. Em sinh ra để làm bầu sô.',fail:'Đá thua, bao nguyên hàng ghế đá uống nước mía. Thôi vui là chính.',failFx:{money:-20,aff:{chiVy:8}}}]},
  s_ho:{npc:'cuSau',text:'Được, chưa xỉu. Hồi xưa cụ chạy vòng này để quên chuyện buồn, riết rồi quên luôn chuyện buồn là chuyện gì. Con chạy để làm chi?',choices:[
    {label:'Dạ để khỏe mà đi làm',fx:{energy:20,aff:{cuSau:8},xp:15},ok:'Phải. Mà nhớ khỏe để sống nữa nghen con. Uống miếng trà gừng đi.'},
    {label:'Dạ để nghe cụ kể chuyện',hint:'Cụ Sáu rất vui',fx:{aff:{cuSau:16}},ok:'Trời, con cháu cụ còn không nói câu đó. Ngồi xuống, chuyện này hơi dài, từ hồi có xe thổ mộ lận.'},
    {label:'Con đấu với cụ một ván cờ',check:{stat:'lanhLoi',need:6},fx:{points:1,aff:{cuSau:10}},ok:'…Chiếu tướng hả? Khoan, để cụ coi lại. Ba mươi năm rồi mới có đứa ăn được con xe của cụ.',fail:'Mười hai nước là hết cờ. Mai ra đây, cụ chỉ cho đường pháo đầu.',failFx:{aff:{cuSau:9}}}]},
  /* chuyện dọc đường */
  ev_vi:{title:'Cái bóp rơi',text:'Bên lề có cái bóp căng phồng. Bên trong có 120k, tấm hình gia đình và phiếu giữ xe chợ Tân Bình.',choices:[
    {label:'Đem ra bãi giữ xe trả',hint:'Tốn 5 năng lượng',tire:5,fx:{aff:{coDieu:6,chuBayCa:6},xp:20,money:20},ok:'Người mất đứng khóc ngay cổng chợ. Họ dúi cho bạn 20k, chú Bảy với cô Diệu đứng coi, gật gù.'},
    {label:'Lấy tiền, bỏ bóp lại',hint:'Nhận 120k, có người nhìn thấy',fx:{money:120,aff:{coDieu:-8,chuBayCa:-8,beNa:-5}},ok:'Bạn đút tiền vô túi. Quay lại thì thấy bé Na đang đứng nhìn. Con bé không nói gì hết.'}]},
  ev_veso:{title:'Xấp vé số ế',text:'Bà cụ bán vé số đứng nép dưới mái hiên, còn đúng một tờ. "Mua giùm bà cho bà về, con."',choices:[
    {label:'Mua giùm bà 10k',cost:10,fx:{xp:12,luck:{p:.12,money:100,text:'Chiều dò số: trúng giải khuyến khích 100k!'}},ok:'Bà cụ cười móm mém: "Trúng hay không thì bữa nay con cũng có phước rồi."'},
    {label:'Dạ con xin lỗi, con kẹt quá',fx:{},ok:'"Không sao con, chạy xe cẩn thận nghen."'}]},
  ev_bom:{title:'Khách không nghe máy',text:'Có đơn đặt thêm một phần cơm mà giờ khách khóa máy. Phần cơm còn nóng hổi trên tay bạn.',choices:[
    {label:'Ăn luôn, để nguội uổng',hint:'Hồi 30 năng lượng',fx:{energy:30,aff:{chuTu:-3}},ok:'Ngon thiệt. Chú Tư biết chuyện chỉ nói: "Lần sau kêu chú ăn chung."'},
    {label:'Đem cho chú bảo vệ đang trực',fx:{aff:{chuTu:6},xp:15},ok:'Chú bảo vệ cảm động. Hôm sau chú đặt liền năm phần của chú Tư.'},
    {label:'Rao bán lại cho người đi đường',check:{stat:'duyen',need:4},fx:{money:30},ok:'"Cơm tấm nóng, khách bỏ em lượm!" Bán được liền 30k.',fail:'Rao mười phút, cơm nguội, bạn đành ăn cho đỡ buồn.',failFx:{energy:10}}]},
  ev_ngap:{title:'Xe chết máy giữa mưa',text:'Đường ngập, một người đang gồng mình đẩy chiếc xe chết máy, trên xe chở hai bao gạo.',choices:[
    {label:'Xuống đẩy phụ',hint:'Tốn 12 năng lượng',tire:12,fx:{aff:{anhTai:8},money:25,xp:20},ok:'Đẩy tới tiệm anh Tài thì trời tạnh. Người đó gửi bạn 25k, anh Tài gửi bạn cái khăn khô.'},
    {label:'Chỉ đường tới tiệm anh Tài',fx:{aff:{anhTai:3},xp:8},ok:'"Đẩy hai trăm thước nữa, thấy ông nào mặt nhọ là đúng." Người ta cảm ơn rối rít.'}]},
  ev_cupdien:{title:'Hẻm cúp điện',text:'Đêm qua cúp điện, cả hẻm đem chiếu ra sân nằm. Sáng nay ai cũng ngáp, mà ai cũng vui.',choices:[
    {label:'Kể tiếp chuyện ma hôm qua cho Na',fx:{aff:{beNa:8,baHai:-2}},ok:'Na đòi nghe nữa. Bà Hai thì đòi bạn nín: "Tối bà không dám đi toilet!"'},
    {label:'Phụ bà Hai coi lại cầu dao',check:{stat:'lanhLoi',need:4},fx:{aff:{baHai:8},money:20},ok:'Hóa ra con mèo nằm lên cầu dao. Bà Hai trả công 20k, trừ con mèo một con cá.',fail:'Bạn coi một hồi, đèn sáng lên. Do điện lực mở lại. Bà Hai vẫn khen cho vui.',failFx:{aff:{baHai:3}}}]}
};
/* ---------- luật giao thông trong game: fine nghìn đồng, pts điểm bằng lái ---------- */
DATA.law={
  den:{name:'Vượt đèn đỏ',fine:60,pts:4,warn:'Đèn đỏ là dừng trước vạch. Lần đầu anh nhắc, lần sau lập biên bản.',say:'Đèn đỏ rành rành mà em vẫn chạy.'},
  nguoc:{name:'Đi ngược chiều',fine:50,pts:3,warn:'Ở mình đi bên phải. Em đang đi thẳng vô mặt người ta đó. Lần đầu anh nhắc.',say:'Em đang chạy ngược chiều.'},
  le:{name:'Chạy xe trên vỉa hè',fine:40,pts:2,warn:'Vỉa hè để người ta đi bộ. Chỉ được băng ngang để vô nhà. Lần đầu anh nhắc.',say:'Vỉa hè không phải đường tắt nghen em.'},
  mu:{name:'Không đội mũ bảo hiểm',fine:40,pts:0,warn:'Mũ bảo hiểm đâu em? Sạp cô Diệu có mũ cũ 35k, mua về là tự đội khi lên xe. Lần đầu anh nhắc.',say:'Lại không đội mũ bảo hiểm.'},
  cv:{name:'Chạy xe vào công viên',fine:50,pts:2,warn:'Cổng có biển cấm xe máy đó. Xuống xe đi bộ nghen. Lần đầu anh nhắc.',say:'Biển cấm xe to vậy mà em không thấy hả?'},
  bang:{name:'Băng qua đường sai chỗ',fine:15,pts:0,warn:'Đi bộ cũng có luật. Qua đường thì kiếm vạch trắng mà đi. Lần đầu anh nhắc.',say:'Vạch qua đường ở kia mà em băng ngang đây.'}
};
DATA.quiz=[
  ['Đèn vàng vừa bật, xe em chưa tới vạch dừng. Em làm gì?',['Dừng lại trước vạch','Tăng ga cho kịp','Bóp kèn rồi chạy'],'Đèn vàng là phải dừng trước vạch, trừ khi đã sát quá, dừng gấp sẽ nguy hiểm.'],
  ['Xe máy đi bên nào của đường?',['Bên phải theo chiều đi của mình','Bên nào trống thì đi','Bên trái cho mát'],'Ở mình đi bên phải.'],
  ['Đội mũ bảo hiểm sao cho đúng?',['Cài quai chắc chắn','Đội cho có, khỏi cài','Treo ở xe là được'],'Không cài quai thì té là mũ bay trước.'],
  ['Có người đang qua đường trên vạch trắng. Em làm gì?',['Giảm tốc, nhường đường','Bóp kèn cho họ đứng lại','Lách qua thiệt lẹ'],'Người đi bộ trên vạch được nhường.'],
  ['Khi nào xe máy được lên vỉa hè?',['Băng ngang để vô nhà, cơ quan','Khi kẹt xe','Khi trời mưa'],'Kẹt xe không phải lý do để leo lề.'],
  ['Bằng lái xe có mấy điểm?',['12 điểm','10 điểm','Bao nhiêu tùy mặt'],'12 điểm. Sai nặng trừ nhiều.'],
  ['Uống một lon bia rồi thì lái xe được không?',['Không, dù chỉ một lon','Được nếu thấy tỉnh','Được nếu chạy chậm'],'Có nồng độ cồn là không lái.'],
  ['Đang chạy xe máy mà có điện thoại. Em làm gì?',['Tấp vô lề an toàn rồi nghe','Kẹp điện thoại vô mũ','Vừa chạy vừa nghe chút xíu'],'Dùng tay cầm điện thoại khi chạy xe là bị phạt.']
];
DATA.events=[
  {id:'ev_vi',on:'job',min:3},{id:'ev_veso',on:'job',min:4},{id:'ev_bom',on:'job',min:5},
  {id:'ev_ngap',on:'job',min:2,rain:true},{id:'ev_cupdien',on:'sleep',min:4}
];

/* ---------- câu chào: when gồm time (sang,trua,chieu,toi), rain, rush, affMin, affMax, debt, qMin, flag ---------- */
const L=(t,when)=>({t,when:when||{}});
DATA.lines={
  anhLam:[L('Đi đường nhớ nhìn đèn, đừng nhìn điện thoại.'),L('Anh đứng đây không phải để phạt. Mà sai thì anh phạt.'),L('Xe máy dừng ngoài cổng nghen em. Trong công viên có con nít.'),L('Sáng sớm ai cũng vội. Vội mà tới nơi mới tính.',{time:'sang'}),L('Tối đường vắng càng phải đi chậm. Đường vắng chớ không phải đường đua.',{time:'toi'}),L('Mưa trơn lắm. Giảm ga, giữ khoảng cách.',{rain:true}),L('Giờ này kẹt. Ai leo lề là anh thấy hết đó.',{rush:true}),L('Em chạy đàng hoàng, anh nhớ mặt. Nhớ theo nghĩa tốt.',{affMin:30})],
  chiVy:[L('Đá cầu là phải thả lỏng. Lỏng cái chân thôi, đừng lỏng con mắt.'),L('Trái cầu này ba cọng lông gà, một trời kỷ niệm.'),L('Sáng sớm gió nhẹ, đá đã nhất luôn!',{time:'sang'}),L('Trưa nắng đá một trái bằng tập gym một tháng.',{time:'trua'}),L('Đèn công viên sáng rồi, làm thêm hiệp nữa hông?',{time:'toi'}),L('Mưa thì trái cầu nặng như trái mít. Chờ tạnh đi em.',{rain:true}),L('Đội trưởng tương lai tới rồi nè!',{affMin:30})],
  cuSau:[L('Đi một ngày đàng, về vẫn phải rửa chén.'),L('Ông kia đánh cờ ăn gian. Mà cụ cũng vậy nên huề.'),L('Trời mát, chạy một vòng cho máu nó lưu thông.',{time:'sang'}),L('Nắng vầy ngồi gốc cây là khôn nhất.',{time:'trua'}),L('Tối cụ ngủ sớm. Chín giờ là cụ tắt máy.',{time:'toi'}),L('Mưa công viên đẹp lắm. Già rồi mới có thì giờ ngắm.',{rain:true}),L('Con lại ra hả? Ngồi đây, để cụ kể tiếp cái khúc xe thổ mộ.',{affMin:30})],
  baHai:[L('Đi đâu đó? Nhớ khóa cửa. Hẻm này không có trộm mà có mèo.'),L('Bà mới lau cái sân. Con đi nhón chân giùm bà.'),L('Dậy sớm dữ ta. Người ta dậy sớm người ta giàu, con dậy sớm con ráng.',{time:'sang'}),L('Trưa nắng vậy mà chạy ngoài đường hả? Vô uống miếng nước đi con.',{time:'trua'}),L('Khuya rồi con. Tivi nhà bà chiếu tới tập cuối, bà không rảnh nói chuyện lâu đâu.',{time:'toi'}),L('Mưa rồi! Đồ ai phơi ngoài sân kìa? Của con đó!',{rain:true}),L('Bà không hối. Bà chỉ đứng đây, cầm cuốn sổ, nhìn con thôi.',{debt:true}),L('Con nhớ hôm nay thứ mấy hông? Bà thì nhớ con thiếu {no}.',{debt:true}),L('Nói thiệt, bà chưa ưa con lắm. Ráng lên.',{affMax:9}),L('Nồi canh chua còn trên bếp đó, đói thì vô múc, đừng khách sáo.',{affMin:45}),L('Có con trong hẻm bà ngủ ngon hơn. Đừng kể ai nghe bà nói vậy.',{affMin:70}),L('Mái mới, mưa rớt nghe êm ru. Bà thích ngồi nghe.',{qMin:5,rain:true})],
  chuTu:[L('Sườn nướng phải nghe tiếng xèo. Không xèo là sườn buồn.'),L('Ăn chưa? Câu này chú hỏi thiệt chớ không phải chào.'),L('Sáng sớm khách đông như hội. Con đứng né qua bên kẻo dính nước mắm.',{time:'sang'}),L('Trưa rồi, đơn nhiều lắm, chạy hông?',{time:'trua'}),L('Tối bán tới hết sườn thì nghỉ. Hết sườn chớ không hết chuyện.',{time:'toi'}),L('Mưa vầy ai cũng làm biếng nấu. Đơn nổ rần rần, tiền công cao hơn đó.',{rain:true}),L('Giờ này kẹt xe lắm. Chạy hẻm, đừng chạy đường lớn.',{rush:true}),L('Thấy bà Hai cầm cuốn sổ đi tới đi lui. Con lo mà trả bả đi.',{debt:true}),L('Con cầm miếng trứng này ăn đi, chú lỡ tay chiên dư. Lỡ hoài.',{affMin:50}),L('Chú tính để công thức mỡ hành lại cho con. Mà thôi, từ từ.',{affMin:75})],
  beNa:[L('Suỵt! Em đang theo dõi con mèo. Nó giấu lon ở đâu đó.'),L('Sếp ơi, hôm nay giá nhôm lên á. Em đọc trên miếng báo gói xôi.'),L('Em học buổi chiều. Buổi sáng em làm giám đốc.',{time:'sang'}),L('Tối rồi mà em chưa buồn ngủ. Sếp có chuyện ma hông?',{time:'toi'}),L('Mưa là lon nó tự trôi tới. Khỏi đi kiếm luôn!',{rain:true}),L('Bà Hai kêu em đếm coi sếp thiếu nhiêu. Em đếm hết hai bàn tay rồi.',{debt:true}),L('Em chưa tin sếp lắm đâu nha. Em đang quan sát.',{affMax:5}),L('Em vẽ hình sếp nè! Cái này là xe, còn cái này là… cũng là xe.',{affMin:40}),L('Mai mốt lớn em cũng muốn làm thổ địa như sếp.',{qMin:5})],
  coDieu:[L('Vô coi đi cưng! Không mua cũng coi, coi xong mua cũng được.'),L('Hàng này chị lấy tận xưởng. Xưởng nào thì bí mật.'),L('Mở hàng đi cưng, sáng sớm chị lấy vía, không thách nhiều đâu.',{time:'sang'}),L('Trưa vắng khách, chị buồn chị bớt cho. Bớt ít thôi, buồn vừa vừa.',{time:'trua'}),L('Sắp dọn sạp rồi, lựa lẹ đi cưng.',{time:'toi'}),L('Mưa tạt ướt hết đồ rồi! Cưng đứng xích qua che giùm chị cái.',{rain:true}),L('Thấy cưng là chị biết sắp bị trả giá rồi đó.',{affMin:30}),L('Khách ruột tới! Lấy ghế ngồi, để chị lấy hàng mới giấu bên trong.',{affMin:60}),L('Bà Hai kể cưng thiếu tiền phòng hả? Vậy lựa món rẻ rẻ thôi nghen.',{debt:true})],
  anhTai:[L('Xe em để đó, anh nghe tiếng máy là biết em chạy ẩu.'),L('Con ốc dư này của xe nào ta? Thôi kệ, chạy được là được.'),L('Sáng mới mở cửa, để anh uống miếng cà phê cho tay hết run cái đã.',{time:'sang'}),L('Trưa nóng, sờ cái pô còn mát hơn sờ mặt đường.',{time:'trua'}),L('Tối rồi anh vẫn sửa. Xe người ta hư đâu có coi giờ.',{time:'toi'}),L('Mưa là mùa làm ăn của anh. Nói vậy chớ em chạy chậm thôi.',{rain:true}),L('Giờ này kẹt cứng. Em đứng đây coi người ta bóp kèn cho vui.',{rush:true}),L('Xe em giờ nghe êm rồi. Anh hơi nhớ tiếng tạch tạch khục.',{qMin:3}),L('Bữa nào rảnh anh dạy em thay nhớt. Khỏi học phí, đem cơm tấm qua là được.',{affMin:45})],
  anhPhat:[L('Đi đâu em? À quên, em có xe.'),L('Anh chạy khu này mười năm, lô cốt nào anh cũng biết tên.'),L('Sáng nay chở ông khách ngủ gục trên vai anh. Ấm áp ghê.',{time:'sang'}),L('Trưa anh ngủ trên yên xe. Nghệ thuật cả đó, đừng thử.',{time:'trua'}),L('Tối khách nhậu về nhiều. Chở mà nghe hát miễn phí.',{time:'toi'}),L('Áo mưa anh có hai cái, một cái rách, một cái rách hơn.',{rain:true}),L('Kẹt vầy thì đi bộ còn nhanh hơn. Mà nói nhỏ thôi, khách nghe.',{rush:true}),L('Em chạy qua đây hoài mà không chào nha.',{affMax:5}),L('Có mối nào ngon anh chừa cho. Anh em mà.',{affMin:40}),L('Tiền ông môi giới anh trả rồi. Ngủ ngon hẳn em ạ.',{flag:'phatTheo'})],
  coBa:[L('Ngồi đi con. Ghế thấp mà tình cao.'),L('Khách ngồi bàn kia gọi một ly từ hồi tám giờ. Đá tan ba lần rồi.'),L('Sáng mà thiếu cà phê thì người ta chỉ mới thức có một nửa.',{time:'sang'}),L('Trưa uống trà đá thôi con, cà phê nữa là tối nằm đếm thằn lằn.',{time:'trua'}),L('Tối quán cô mở nhạc xưa. Ai thất tình thì giảm giá bánh mì.',{time:'toi'}),L('Mưa rơi mái hiên, cà phê nhỏ giọt. Cô mở quán cũng vì mấy bữa vầy.',{rain:true}),L('Nợ tiền phòng hả con? Uống ly trà đá cho tỉnh rồi chạy đơn tiếp.',{debt:true}),L('Cô pha dư một ly nè. Dư cố ý đó.',{affMin:50}),L('Cà phê muối bán được hai ly. Một ly cô mua.',{flag:'phaMan'})],
  chuBayCa:[L('Cá tươi đây! Nó nhìn con kìa, chào nó đi.'),L('Ve chai chú cũng mua. Bán cá có mùi, ve chai không mùi, chú cân bằng cuộc sống.'),L('Sáng cá còn nhảy, chú cũng còn nhảy. Trưa là hai bên nằm hết.',{time:'sang'}),L('Trưa rồi, cá bớt giá, chú bớt nói.',{time:'trua'}),L('Còn mấy con cuối. Tụi nó lì giống chú.',{time:'toi'}),L('Mưa! Cá tưởng được thả, mừng quá trời.',{rain:true}),L('Mặt lạ ha. Mua gì hay chỉ đứng ngửi?',{affMax:5}),L('Mày lượm ve chai mà cười hoài, chú thấy cũng có tương lai.',{affMin:25}),L('Để dành cho mày cái đầu cá nấu canh. Đầu là ngon nhất, chú nói thiệt.',{affMin:55})]
};

/* ---------- lời trả giá của cô Diệu ---------- */
DATA.haggle={
  open:['Món này {gia}. Chị nói một tiếng thôi, mà cưng trả hai tiếng cũng được.','{gia} nha cưng. Hàng đẹp, người bán cũng đẹp.','Mắt cưng tinh dữ. {gia}, bao đổi trong ngày, miễn đừng đổi.'],
  happyOk:['Rồi, {gia}! Bán cho vui, chớ lời lãi gì đâu.','{gia} thì {gia}. Coi như chị mua nụ cười.','Chốt {gia}! Đừng kể ai nghen, chị mang tiếng hiền.'],
  ok:['Thôi được, {gia}. Gói lại liền kẻo chị đổi ý.','{gia}. Bán xong chị phải ngồi thở chút.'],
  close:['Gần tới rồi đó cưng, nhích chút xíu nữa thôi. {gia}.','Trời, còn chút xíu mà cũng không chịu thêm. {gia} nha.','Nghe cũng xuôi tai rồi đó. {gia}, chịu hông?'],
  mid:['Giá đó thì chị bán cái tay áo thôi. {gia}.','Cưng trả vậy chị về kể chồng, chồng chị khóc. {gia}.','Chưa được đâu, tiền vải còn chưa tới. {gia}.'],
  low:['Ủa cưng mua cho búp bê hả? {gia}, không bớt.','Giá đó là giá hồi chị mới biết đi. {gia}.','Trả vậy chị tưởng cưng hỏi đường. {gia}.'],
  same:['Nói hoài một giá, chị tưởng cái loa. {gia}.','Ủa mới nghe rồi mà. Thêm chút đi, {gia}.'],
  final:['Thôi, giá chót {gia}. Lấy thì lấy, không lấy chị đi ăn bún.'],
  mad:['Thôi khỏi! Hôm nay chị không trả giá với cưng nữa. Mai quay lại, chị quên thì chị bán.'],
  closed:['Hồi nãy trả giá mệt rồi. Hôm nay đúng giá thôi cưng.'],
  dealt:['Mình chốt {gia} rồi đó, đừng có kỳ kèo thêm.'],
  bad:['Cưng nói con số đàng hoàng coi, chị đang cầm máy tính nè.']
};
if(typeof module!='undefined'&&module.exports)module.exports=DATA;else window.DATA=DATA;
})();
